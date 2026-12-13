#include "Modules/ModuleManager.h"
#include "Editor.h"
#include "EngineUtils.h"
#include "GameFramework/PlayerStart.h"
#include "HAL/IConsoleManager.h"

class FGameDevLearningHelper : public IModuleInterface
{
public:
    void StartupModule() override
    {
        Command = IConsoleManager::Get().RegisterConsoleCommand(
            TEXT("Learning.CheckLevel"),
            TEXT("Count Player Start actors in the open editor level."),
            FConsoleCommandDelegate::CreateRaw(this, &FGameDevLearningHelper::CheckLevel),
            ECVF_Default);
    }

    void ShutdownModule() override
    {
        if (Command) { IConsoleManager::Get().UnregisterConsoleObject(Command); }
    }

private:
    void CheckLevel()
    {
        UWorld* World = GEditor ? GEditor->GetEditorWorldContext().World() : nullptr;
        if (!World)
        {
            UE_LOG(LogTemp, Warning, TEXT("Open a level before running Learning.CheckLevel."));
            return;
        }
        int32 Starts = 0;
        for (TActorIterator<APlayerStart> Actor(World); Actor; ++Actor) { ++Starts; }
        UE_LOG(LogTemp, Display, TEXT("%s: %d Player Start actor(s)."), *World->GetMapName(), Starts);
    }

    IConsoleObject* Command = nullptr;
};

IMPLEMENT_MODULE(FGameDevLearningHelper, GameDevLearningHelper)

