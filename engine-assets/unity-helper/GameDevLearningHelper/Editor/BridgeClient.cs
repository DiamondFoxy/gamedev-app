using System;
using System.IO;
using System.Text;
using UnityEditor;
using UnityEngine;
using UnityEngine.Networking;

namespace GameDevLearning
{
    public enum BridgeState { Starting, Connected, AppClosed, Reinstall, Error }

    /// <summary>
    /// Connects to the Game Dev Learning desktop app on this computer. The app
    /// writes its port and a private token to ~/.gamedevlearning/engine-bridge.json.
    /// </summary>
    [InitializeOnLoad]
    public static class BridgeClient
    {
        const double Interval = 3.0;
        static double next;
        static UnityWebRequest pending;
        static Connection connection;
        static DateTime connectionWritten;

        public static Snapshot Latest { get; private set; }
        public static BridgeState State { get; private set; } = BridgeState.Starting;
        public static string Message { get; private set; } = "Looking for Game Dev Learning…";
        public static event Action Changed;

        static string OpenedKey => "GameDevLearning.WindowShown." + ProjectName;

        public static string ProjectName =>
            Path.GetFileName(Path.GetDirectoryName(Application.dataPath)) ?? "Unity project";

        static BridgeClient()
        {
            EditorApplication.update += Tick;
        }

        public static void Refresh() => next = 0;

        static string ConnectionPath =>
            Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), ".gamedevlearning", "engine-bridge.json");

        static bool LoadConnection()
        {
            try
            {
                var file = new FileInfo(ConnectionPath);
                if (!file.Exists) return false;
                if (connection != null && file.LastWriteTimeUtc == connectionWritten) return true;
                connection = JsonUtility.FromJson<Connection>(File.ReadAllText(file.FullName));
                connectionWritten = file.LastWriteTimeUtc;
                return connection != null && connection.port > 0 && !string.IsNullOrEmpty(connection.token);
            }
            catch (Exception)
            {
                connection = null;
                return false;
            }
        }

        static string Url(string path) =>
            "http://127.0.0.1:" + connection.port + path + "?engine=unity&project=" + UnityWebRequest.EscapeURL(ProjectName);

        static void Tick()
        {
            if (pending != null)
            {
                if (!pending.isDone) return;
                Finish(pending);
                pending.Dispose();
                pending = null;
            }
            if (EditorApplication.timeSinceStartup < next) return;
            next = EditorApplication.timeSinceStartup + Interval;
            if (!LoadConnection())
            {
                Set(BridgeState.AppClosed, "Open the Game Dev Learning app on this computer.");
                return;
            }
            pending = UnityWebRequest.Get(Url("/v1/snapshot"));
            pending.SetRequestHeader("Authorization", "Bearer " + connection.token);
            pending.timeout = 4;
            pending.SendWebRequest();
        }

        static void Finish(UnityWebRequest request)
        {
            if (request.result == UnityWebRequest.Result.ConnectionError)
            {
                connection = null;
                Set(BridgeState.AppClosed, "Open the Game Dev Learning app on this computer.");
                return;
            }
            if (request.responseCode == 401 || request.responseCode == 403)
            {
                connection = null;
                Set(BridgeState.Reinstall, "The app did not accept this plugin. Restart the app, or reinstall the plugin from Engine Connect.");
                return;
            }
            if (request.result != UnityWebRequest.Result.Success)
            {
                Set(BridgeState.Error, "Could not read your progress: " + request.error);
                return;
            }
            try
            {
                Latest = JsonUtility.FromJson<Snapshot>(request.downloadHandler.text);
            }
            catch (Exception error)
            {
                Set(BridgeState.Error, "Unexpected reply from the app: " + error.Message);
                return;
            }
            Set(BridgeState.Connected, "Connected to Game Dev Learning");
            if (!EditorPrefs.GetBool(OpenedKey, false))
            {
                EditorPrefs.SetBool(OpenedKey, true);
                LearningWindow.Open();
            }
        }

        static void Set(BridgeState state, string message)
        {
            State = state;
            Message = message;
            Changed?.Invoke();
        }

        /// <summary>Ticks or unticks a step in the app.</summary>
        public static void Check(string item, int step, bool value)
        {
            if (!LoadConnection()) return;
            var body = JsonUtility.ToJson(new CheckRequest { item = item, step = step, @checked = value });
            var request = new UnityWebRequest(Url("/v1/check"), "POST")
            {
                uploadHandler = new UploadHandlerRaw(Encoding.UTF8.GetBytes(body)),
                downloadHandler = new DownloadHandlerBuffer(),
                timeout = 4,
            };
            request.SetRequestHeader("Content-Type", "application/json");
            request.SetRequestHeader("Authorization", "Bearer " + connection.token);
            var operation = request.SendWebRequest();
            operation.completed += _ =>
            {
                request.Dispose();
                Refresh();
            };
        }
    }
}
