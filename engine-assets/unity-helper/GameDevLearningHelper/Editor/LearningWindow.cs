using UnityEditor;
using UnityEngine;

namespace GameDevLearning
{
    /// <summary>Window → Game Dev Learning: progress and the current task's steps.</summary>
    public class LearningWindow : EditorWindow
    {
        Vector2 scroll;
        GUIStyle wrap;
        GUIStyle heading;

        [MenuItem("Window/Game Dev Learning")]
        public static void Open()
        {
            var window = GetWindow<LearningWindow>("Game Dev Learning");
            window.minSize = new Vector2(300, 320);
            window.Show();
        }

        void OnEnable()
        {
            BridgeClient.Changed += Repaint;
            BridgeClient.Refresh();
        }

        void OnDisable() => BridgeClient.Changed -= Repaint;

        void Styles()
        {
            if (wrap != null) return;
            wrap = new GUIStyle(EditorStyles.label) { wordWrap = true, richText = false };
            heading = new GUIStyle(EditorStyles.boldLabel) { fontSize = 13, wordWrap = true };
        }

        void OnGUI()
        {
            Styles();
            var snapshot = BridgeClient.Latest;
            using (new EditorGUILayout.HorizontalScope(EditorStyles.toolbar))
            {
                GUILayout.Label(BridgeClient.State == BridgeState.Connected ? "● Connected" : "○ " + BridgeClient.State, EditorStyles.miniLabel);
                GUILayout.FlexibleSpace();
                if (GUILayout.Button("Refresh", EditorStyles.toolbarButton)) BridgeClient.Refresh();
            }
            scroll = EditorGUILayout.BeginScrollView(scroll);
            if (BridgeClient.State != BridgeState.Connected || snapshot == null)
            {
                EditorGUILayout.HelpBox(BridgeClient.Message, MessageType.Info);
                EditorGUILayout.EndScrollView();
                return;
            }
            LearnerView(snapshot);
            if (snapshot.learner != null && !snapshot.learner.allowed)
            {
                EditorGUILayout.HelpBox("Your steps appear here with Learner Plus or Creator Tier. Upgrade in the app under Creator Tier.", MessageType.Warning);
            }
            else if (!snapshot.HasTask)
            {
                EditorGUILayout.HelpBox("Open a tutorial task, chapter step or glossary term in the app. It appears here.", MessageType.Info);
            }
            else
            {
                TaskView(snapshot.task);
            }
            EditorGUILayout.EndScrollView();
        }

        void LearnerView(Snapshot snapshot)
        {
            var learner = snapshot.learner;
            var progress = snapshot.progress;
            if (learner == null) return;
            EditorGUILayout.Space();
            GUILayout.Label(learner.name + " · " + learner.plan, heading);
            GUILayout.Label("Level " + learner.level + " · " + learner.xp + " XP · " + learner.gems + " gems", wrap);
            if (progress != null && progress.tasksTotal > 0)
            {
                var rect = GUILayoutUtility.GetRect(18, 18, GUILayout.ExpandWidth(true));
                EditorGUI.ProgressBar(rect, (float)progress.tasksPassed / progress.tasksTotal,
                    progress.tasksPassed + " of " + progress.tasksTotal + " tasks passed");
                GUILayout.Label(progress.termsLearned + " of " + progress.termsTotal + " glossary terms learned", EditorStyles.miniLabel);
            }
            EditorGUILayout.Space();
        }

        void TaskView(LearningTask task)
        {
            GUILayout.Label(task.title + (task.passed ? "  ✓ Passed" : ""), heading);
            Section("① What to do");
            GUILayout.Label(task.goal, wrap);
            if (!string.IsNullOrEmpty(task.result)) GUILayout.Label("End result: " + task.result, wrap);

            Section("② Where to find it");
            if (!task.available)
                EditorGUILayout.HelpBox(string.IsNullOrEmpty(task.note) ? "Unity has no direct equivalent." : task.note, MessageType.Info);
            if (!string.IsNullOrEmpty(task.name)) GUILayout.Label(task.name, EditorStyles.boldLabel);
            if (!string.IsNullOrEmpty(task.panel)) GUILayout.Label("Panel: " + task.panel, wrap);
            if (task.trails != null)
                for (var i = 0; i < task.trails.Length; i++)
                    GUILayout.Label((i == 0 ? "" : "then ") + task.trails[i], wrap);
            if (task.available && !string.IsNullOrEmpty(task.note)) GUILayout.Label(task.note, wrap);
            if (task.unverified) EditorGUILayout.HelpBox("⚠ Check in your version: this location has not been confirmed in every Unity release.", MessageType.None);

            Section("③ How to do it");
            if (task.steps != null)
                foreach (var step in task.steps) StepView(task, step);
            if (!string.IsNullOrEmpty(task.check)) EditorGUILayout.HelpBox("✓ You should now see: " + task.check, MessageType.None);
            if (task.mistakes != null && task.mistakes.Length > 0)
            {
                GUILayout.Label("Common mistakes", EditorStyles.boldLabel);
                foreach (var mistake in task.mistakes) GUILayout.Label("• " + mistake.problem + " → " + mistake.fix, wrap);
            }

            Section("④ Questions");
            GUILayout.Label(task.passed ? "Passed. Open the next task in the app." : "Answer the questions in the Game Dev Learning app when your steps are done.", wrap);
        }

        void StepView(LearningTask task, Step step)
        {
            using (new EditorGUILayout.VerticalScope(EditorStyles.helpBox))
            {
                var value = EditorGUILayout.ToggleLeft((step.index + 1) + ". " + step.text, step.@checked, wrap);
                if (value != step.@checked)
                {
                    step.@checked = value;
                    BridgeClient.Check(task.id, step.index, value);
                }
                if (!string.IsNullOrEmpty(step.location)) GUILayout.Label("Where: " + step.location, EditorStyles.miniLabel);
                if (!string.IsNullOrEmpty(step.code))
                {
                    EditorGUILayout.SelectableLabel(step.code, EditorStyles.textArea, GUILayout.MinHeight(48));
                    if (GUILayout.Button("Copy code", GUILayout.Width(90))) EditorGUIUtility.systemCopyBuffer = step.code;
                }
                if (!string.IsNullOrEmpty(step.see)) GUILayout.Label("✓ " + step.see, EditorStyles.miniLabel);
            }
        }

        static void Section(string title)
        {
            EditorGUILayout.Space();
            GUILayout.Label(title, EditorStyles.boldLabel);
        }
    }
}
