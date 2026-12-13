using UnityEditor;
using UnityEngine;
using UnityEngine.SceneManagement;

public static class LearningTools
{
    [MenuItem("Tools/Game Dev Learning/Check Current Scene")]
    private static void CheckCurrentScene()
    {
        Scene scene = SceneManager.GetActiveScene();
        bool hasCamera = Object.FindFirstObjectByType<Camera>() != null;
        bool hasCollider = Object.FindFirstObjectByType<Collider2D>() != null;
        string message = $"Scene: {scene.name}\nCamera: {(hasCamera ? "Found" : "Missing")}\n2D collider: {(hasCollider ? "Found" : "Missing")}";
        EditorUtility.DisplayDialog("Scene Check", message, "OK");
    }
}

