import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
let db;
const ids = {
  free: "11111111-1111-1111-1111-111111111111",
  pro: "22222222-2222-2222-2222-222222222222",
  admin: "33333333-3333-3333-3333-333333333333",
  plus: "44444444-4444-4444-4444-444444444444",
};
const unity = "unity-2d-starter-path-1";
const unreal = "unreal-engine-5-blueprints-1";
async function as(tx, role, id = "") {
  await tx.exec("reset role");
  await tx.query("select set_config('app.viewer',$1,true)", [id]);
  await tx.exec("set local role " + role);
}
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
  create role anon; create role authenticated; create role service_role bypassrls;
  create schema auth; create schema storage;
  create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('app.viewer', true),'')::uuid $$;
  grant usage on schema auth,storage to anon,authenticated,service_role;
  create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
  create table storage.objects(id int,bucket_id text,name text);
  alter table storage.objects enable row level security;
  grant select on storage.objects to anon,authenticated;
  create publication supabase_realtime;
 `);
  const root = new URL("../supabase/migrations/", import.meta.url);
  for (const file of readdirSync(root).sort()) {
    try {
      await db.exec(readFileSync(new URL(file, root), "utf8"));
    } catch (error) {
      throw new Error(
        file +
          ": " +
          error.message +
          " at " +
          error.position +
          " near " +
          String(error.query ?? "").slice(
            Number(error.position) - 120,
            Number(error.position) + 120,
          ),
      );
    }
  }
  await db.exec(
    readFileSync(new URL("../supabase/seed.sql", import.meta.url), "utf8"),
  );
  for (const [role, id] of Object.entries(ids)) {
    await db.query("insert into auth.users(id,email) values($1,$2)", [
      id,
      role + "@example.test",
    ]);
    await db.query("update profiles set role=$1 where id=$2", [role, id]);
  }
  await db.exec(
    "insert into storage.objects(id,bucket_id) values (1,'public-media'),(2,'pro-media')",
  );
});
afterAll(async () => {
  await db?.close();
});
describe("database authorization", () => {
  it("exposes catalog metadata and Free lessons to guests without exposing Pro bodies or private media", () =>
    db.transaction(async (tx) => {
      await as(tx, "anon");
      const {
        rows: [result],
      } = await tx.query(
        "select catalog() as catalog,lesson_content($1) as free,lesson_content($2) as paid",
        [unity, unreal],
      );
      expect(result.catalog.paths).toHaveLength(24);
      expect(result.catalog.glossary.length).toBeGreaterThanOrEqual(40);
      expect(result.free.steps[0].text).toContain("Sprite");
      expect(result.paid).toBeNull();
      expect(
        result.catalog.paths
          .flatMap((p) => p.lessons)
          .every((l) => !("steps" in l)),
      ).toBe(true);
      expect((await tx.query("select id from storage.objects")).rows).toEqual([
        { id: 1 },
      ]);
    }));
  it("lets Learner Plus read advanced lessons and the editor plugins but not starter projects", async () => {
    await db.transaction(async (tx) => {
      await as(tx, "authenticated", ids.plus);
      const {
        rows: [result],
      } = await tx.query(
        "select current_role_name() as role,lesson_content($1) as paid,engine_asset('unity_helper') as helper",
        [unreal],
      );
      expect(result.role).toBe("plus");
      expect(result.paid.steps).toHaveLength(2);
    });
    await expect(
      db.transaction(async (tx) => {
        await as(tx, "authenticated", ids.plus);
        await tx.query("select engine_asset('unreal_starter')");
      }),
    ).rejects.toThrow(/Creator Tier required/);
  });
  it("restricts raw lesson records and answers while allowing a Pro account through the RPC", () =>
    db.transaction(async (tx) => {
      await as(tx, "authenticated", ids.pro);
      const {
        rows: [result],
      } = await tx.query(
        "select count(*)::int as raw,lesson_content($1) as paid from lessons",
        [unreal],
      );
      expect(result.raw).toBe(0);
      expect(result.paid.steps).toHaveLength(2);
      expect(result.paid.quiz).not.toHaveProperty("answer");
      expect(
        (await tx.query("select id from storage.objects order by id")).rows,
      ).toEqual([{ id: 1 }, { id: 2 }]);
    }));
  it("rejects direct role writes and non-admin operations", async () => {
    await expect(
      db.transaction(async (tx) => {
        await as(tx, "authenticated", ids.free);
        await tx.query("update profiles set role='admin'");
      }),
    ).rejects.toThrow(/permission denied/);
    await expect(
      db.transaction(async (tx) => {
        await as(tx, "authenticated", ids.free);
        await tx.query("select admin_summary()");
      }),
    ).rejects.toThrow(/Administrator/);
    await expect(
      db.transaction(async (tx) => {
        await as(tx, "authenticated", ids.free);
        await tx.query("select record_activity($1,'step',0)", [unreal]);
      }),
    ).rejects.toThrow(/Learner Plus or Creator Tier/);
    await expect(
      db.transaction(async (tx) => {
        await as(tx, "authenticated", ids.free);
        await tx.query(
          "select apply_billing_event('stripe','event',now(),$1,'other',null,true)",
          [ids.free],
        );
      }),
    ).rejects.toThrow(/permission denied/);
  });
  it("allows admins to create, edit and delete glossary entries", () =>
    db.transaction(async (tx) => {
      await as(tx, "authenticated", ids.admin);
      await tx.query(
        "insert into glossary(id,term,category,definition) values ('test-term','Test term','Design','Original')",
      );
      await tx.query(
        "update glossary set definition='Edited' where id='test-term'",
      );
      expect(
        (await tx.query("select definition from glossary where id='test-term'"))
          .rows,
      ).toEqual([{ definition: "Edited" }]);
      await tx.query("delete from glossary where id='test-term'");
      expect(
        (await tx.query("select * from glossary where id='test-term'")).rows,
      ).toHaveLength(0);
    }));
});
describe("transactional guest sync and rewards", () => {
  it("validates answers and prerequisites, imports once, and awards XP once per event", async () => {
    await expect(
      db.transaction(async (tx) => {
        await as(tx, "authenticated", ids.free);
        await tx.query("select record_activity($1,'complete',0)", [unity]);
      }),
    ).rejects.toThrow(/steps and quiz/);
    const payload = [
      { lesson: unity, kind: "complete", index: 0 },
      { lesson: unity, kind: "quiz", choice: 1, index: 0 },
      { lesson: unity, kind: "step", index: 0 },
      { lesson: unity, kind: "step", index: 1 },
      { lesson: unreal, kind: "step", index: 0 },
    ];
    await db.transaction(async (tx) => {
      await as(tx, "authenticated", ids.free);
      expect(
        (
          await tx.query("select import_guest($1,$2) as count", [
            JSON.stringify(payload),
            unity,
          ])
        ).rows[0].count,
      ).toBe(4);
      expect(
        (
          await tx.query("select record_activity($1,'step',0) as inserted", [
            unity,
          ])
        ).rows[0].inserted,
      ).toBe(false);
      expect(
        (
          await tx.query("select import_guest($1) as count", [
            JSON.stringify(payload),
          ])
        ).rows[0].count,
      ).toBe(0);
      expect(
        Number((await tx.query("select xp from reward_wallet")).rows[0].xp),
      ).toBe(45);
    });
  });
  it("prevents duplicate claims, spends gems atomically, and blocks trial reuse", async () => {
    await db.transaction(async (tx) => {
      await as(tx, "authenticated", ids.free);
      await tx.query("select reward_action('checkin')");
      await tx.query("select reward_action('quest','step-daily')");
    });
    await expect(
      db.transaction(async (tx) => {
        await as(tx, "authenticated", ids.free);
        await tx.query("select reward_action('checkin')");
      }),
    ).rejects.toThrow(/Already checked/);
    await expect(
      db.transaction(async (tx) => {
        await as(tx, "authenticated", ids.free);
        await tx.query("select reward_action('quest','step-daily')");
      }),
    ).rejects.toThrow(/already claimed/);
    await db.query("update reward_wallet set gems=600 where user_id=$1", [
      ids.free,
    ]);
    await db.transaction(async (tx) => {
      await as(tx, "authenticated", ids.free);
      await tx.query("select reward_action('buy','trial')");
      expect(
        (await tx.query("select gems from reward_wallet")).rows[0].gems,
      ).toBe(300);
      expect(
        (await tx.query("select current_role_name() as role")).rows[0].role,
      ).toBe("pro");
    });
    await db.exec(
      "update entitlements set expires_at=now()-interval '1 minute' where provider='trial'",
    );
    await expect(
      db.transaction(async (tx) => {
        await as(tx, "authenticated", ids.free);
        await tx.query("select reward_action('buy','trial')");
      }),
    ).rejects.toThrow(/90 days/);
    expect(
      (
        await db.query("select gems from reward_wallet where user_id=$1", [
          ids.free,
        ])
      ).rows[0].gems,
    ).toBe(300);
  });
  it("keeps the newest billing update and ignores duplicate event IDs", async () => {
    const update = async (key, date, active) =>
      db.query(
        "select apply_billing_event('stripe',$1,$2,$3,'sub-test',now()+interval '1 day',$4)",
        [key, date, ids.free, active],
      );
    await update("newer", "2026-12-03T00:00Z", true);
    await update("older", "2026-12-02T00:00Z", false);
    await update("newer", "2026-12-04T00:00Z", false);
    expect(
      (
        await db.query(
          "select active from entitlements where provider='stripe'",
        )
      ).rows,
    ).toEqual([{ active: true }]);
  });
});

describe("guided learning and Code Lab", () => {
  it("withholds hosted answers and Pro Lab content from a free learner", () =>
    db.transaction(async (tx) => {
      const freeLearner = "a11d33da-c3d0-42aa-9c45-cc6f02b56828";
      await tx.query("insert into auth.users(id,email) values($1,$2)", [
        freeLearner,
        "restricted@example.test",
      ]);
      await as(tx, "authenticated", freeLearner);
      const row = (
        await tx.query(
          "select course_questions($1) as questions,lab_exercise('unreal-5') as paid",
          [unity],
        )
      ).rows[0];
      expect(row.questions).toHaveLength(5);
      expect(
        row.questions.every((question) => !Object.hasOwn(question, "answer")),
      ).toBe(true);
      expect(row.paid).toBeNull();
    }));
  it("records a wrong attempt, awards XP only on a retry, and makes duplicate receipts idempotent", () =>
    db.transaction(async (tx) => {
      await as(tx, "authenticated", ids.pro);
      const exercise = "godot-1";
      const receipt = crypto.randomUUID();
      await tx.query("select finish_lab($1,$2,$3)", [
        exercise,
        "CharacterBody2D Input.get_vector move_and_slide",
        crypto.randomUUID(),
      ]);
      const sql = "select submit_knowledge($1,$2,$3) as result";
      const wrong = (
        await tx.query(sql, [
          "lab-" + exercise,
          JSON.stringify("An unrelated setup flag"),
          crypto.randomUUID(),
        ])
      ).rows[0].result;
      expect(wrong).toMatchObject({ correct: false, gems: 0, xp: 0 });
      const right = (
        await tx.query(sql, [
          "lab-" + exercise,
          JSON.stringify("CharacterBody2D"),
          receipt,
        ])
      ).rows[0].result;
      expect(right).toMatchObject({ correct: true, gems: 0, xp: 10 });
      const replay = (
        await tx.query(sql, [
          "lab-" + exercise,
          JSON.stringify("CharacterBody2D"),
          receipt,
        ])
      ).rows[0].result;
      expect(replay).toEqual(right);
      const total = (
        await tx.query(
          "select count(*)::int as count from knowledge_attempts where question_id=$1",
          ["lab-" + exercise],
        )
      ).rows[0].count;
      expect(total).toBe(2);
    }));
});

it("sync overwrites only older positions and snippet data for its owner", async () => {
  await db.transaction(async (tx) => {
    const id = "44444444-4444-4444-4444-444444444444";
    await as(tx, "authenticated", ids.pro);
    await tx.query("select public.sync_resume($1,1,now())", [unity]);
    await tx.query("select public.sync_resume($1,0,now()-interval '1 day')", [
      unity,
    ]);
    expect(
      (await tx.query("select last_step from account_state")).rows[0].last_step,
    ).toBe(1);
    const snippet = {
      id,
      title: "New name",
      language: "csharp",
      code: "int x = 1;",
      updated_at: "2026-01-02T00:00:00Z",
    };
    await tx.query("select public.sync_snippet($1)", [snippet]);
    await tx.query("select public.sync_snippet($1)", [
      { ...snippet, title: "Old name", updated_at: "2026-01-01T00:00:00Z" },
    ]);
    expect(
      (await tx.query("select title from code_snippets where id=$1", [id]))
        .rows[0].title,
    ).toBe("New name");
    await as(tx, "authenticated", ids.free);
    expect(
      (await tx.query("select title from code_snippets where id=$1", [id]))
        .rows,
    ).toEqual([]);
  });
});

it("keeps admin drafts private until publication, and restores the previous values", async () => {
  let revision;
  const term = "blueprint";
  const next = "Edited glossary definition";
  const original = (
    await db.query("select definition from glossary where id=$1", [term])
  ).rows[0].definition;
  await db.transaction(async (tx) => {
    await as(tx, "authenticated", ids.admin);
    await tx.query(
      "insert into editor_drafts(editor,scope,item,patch) values ($1,'glossary',$2,$3)",
      [ids.admin, term, { definition: next }],
    );
    await as(tx, "authenticated", ids.free);
    expect((await tx.query("select * from editor_drafts")).rows).toEqual([]);
    expect(
      (await tx.query("select definition from glossary where id=$1", [term]))
        .rows[0].definition,
    ).toBe(original);
  });
  await expect(
    db.transaction(async (tx) => {
      await as(tx, "authenticated", ids.free);
      await tx.query("select public.publish_editor()");
    }),
  ).rejects.toThrow("Administrator access required");
  await db.transaction(async (tx) => {
    await as(tx, "authenticated", ids.admin);
    revision = (await tx.query("select public.publish_editor() as version"))
      .rows[0].version;
    await as(tx, "anon");
    expect(
      (await tx.query("select definition from glossary where id=$1", [term]))
        .rows[0].definition,
    ).toBe(next);
    await as(tx, "authenticated", ids.admin);
    await tx.query("select public.restore_editor($1)", [revision]);
    await as(tx, "anon");
    expect(
      (await tx.query("select definition from glossary where id=$1", [term]))
        .rows[0].definition,
    ).toBe(original);
  });
});
