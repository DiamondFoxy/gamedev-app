const safe =
  /^(?:Play|Stop|Visuals|Sounds|Previous|Next|Back|Learn more|Read more|Monthly|Yearly(?: \(Save \d+%\))?|Close|Cancel|Check answer|Explain this node|Why doesn't my game work\?|Replay guide|Open plan comparison)$/i;

export async function checkSafeControls(page) {
  const tested = [];
  const failures = [];
  const skipped = [];
  const buttons = page.locator(
    'main button:not([disabled]), [role="dialog"] button:not([disabled])',
  );
  const labels = new Set(
    (await buttons.allTextContents())
      .map((label) => label.trim().replace(/\s+/g, " "))
      .filter(Boolean),
  );
  for (const label of labels) {
    if (!safe.test(label)) {
      skipped.push(label);
      continue;
    }
    const button = page
      .getByRole("button", { name: label, exact: true })
      .first();
    if (!(await button.isVisible()) || !(await button.isEnabled())) {
      skipped.push(label);
      continue;
    }
    try {
      await button.click({ timeout: 1750 });
      tested.push(label);
    } catch {
      failures.push(label);
    }
  }
  return { tested, failures, skipped };
}
