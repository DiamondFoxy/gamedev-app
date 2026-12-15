#pragma warning disable 0649 // Fields are filled by JsonUtility.
using System;

namespace GameDevLearning
{
    // Mirrors the JSON the Game Dev Learning app serves at /v1/snapshot.
    [Serializable] public class Snapshot
    {
        public bool connected;
        public AppInfo app;
        public Learner learner;
        public Progress progress;
        public LearningTask task;
        public bool HasTask => task != null && !string.IsNullOrEmpty(task.id);
    }
    [Serializable] public class AppInfo { public string name; public string version; }
    [Serializable] public class Learner
    {
        public string name;
        public string plan;
        public bool allowed;
        public int level;
        public int xp;
        public int gems;
    }
    [Serializable] public class Progress
    {
        public int tasksPassed;
        public int tasksTotal;
        public int termsLearned;
        public int termsTotal;
    }
    [Serializable] public class LearningTask
    {
        public string id;
        public string kind;
        public string title;
        public string goal;
        public string why;
        public string result;
        public bool available;
        public string name;
        public string panel;
        public string[] trails;
        public string note;
        public bool unverified;
        public Step[] steps;
        public string check;
        public Mistake[] mistakes;
        public bool done;
        public bool passed;
    }
    [Serializable] public class Step
    {
        public int index;
        public string text;
        public string location;
        public string code;
        public string see;
        public bool @checked;
    }
    [Serializable] public class Mistake { public string problem; public string fix; }
    [Serializable] class Connection { public int port; public string token; }
    [Serializable] class CheckRequest { public string item; public int step; public bool @checked; }
}
