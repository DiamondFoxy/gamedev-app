using UnrealBuildTool;

public class GameDevLearningHelper : ModuleRules
{
    public GameDevLearningHelper(ReadOnlyTargetRules Target) : base(Target)
    {
        PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
        PrivateDependencyModuleNames.AddRange(new[]
        {
            "Core", "CoreUObject", "Engine", "UnrealEd", "Slate", "SlateCore", "InputCore",
            "ToolMenus", "HTTP", "Json", "ApplicationCore"
        });
    }
}
