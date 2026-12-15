// Game Dev Learning for Unreal Engine 5.4+.
// Window -> Game Dev Learning shows the learner's progress and the current task's
// steps. The plugin reads ~/.gamedevlearning/engine-bridge.json, written by the
// Game Dev Learning desktop app, and talks to it over 127.0.0.1 only.

#include "Modules/ModuleManager.h"
#include "Containers/Ticker.h"
#include "Dom/JsonObject.h"
#include "Editor.h"
#include "EngineUtils.h"
#include "Framework/Commands/UIAction.h"
#include "Framework/Docking/TabManager.h"
#include "GameFramework/PlayerStart.h"
#include "GenericPlatform/GenericPlatformHttp.h"
#include "HAL/IConsoleManager.h"
#include "HAL/PlatformApplicationMisc.h"
#include "HAL/PlatformMisc.h"
#include "HttpModule.h"
#include "Interfaces/IHttpRequest.h"
#include "Interfaces/IHttpResponse.h"
#include "Misc/App.h"
#include "Misc/ConfigCacheIni.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"
#include "Serialization/JsonWriter.h"
#include "Styling/CoreStyle.h"
#include "ToolMenus.h"
#include "Widgets/Docking/SDockTab.h"
#include "Widgets/Input/SButton.h"
#include "Widgets/Input/SCheckBox.h"
#include "Widgets/Layout/SBorder.h"
#include "Widgets/Layout/SScrollBox.h"
#include "Widgets/Notifications/SProgressBar.h"
#include "Widgets/SBoxPanel.h"
#include "Widgets/Text/STextBlock.h"

#define LOCTEXT_NAMESPACE "GameDevLearningHelper"

namespace
{
const FName TabName(TEXT("GameDevLearning"));

FString Str(const TSharedPtr<FJsonObject>& Object, const TCHAR* Key)
{
    FString Value;
    if (Object.IsValid()) { Object->TryGetStringField(Key, Value); }
    return Value;
}

int32 Int(const TSharedPtr<FJsonObject>& Object, const TCHAR* Key)
{
    int32 Value = 0;
    if (Object.IsValid()) { Object->TryGetNumberField(Key, Value); }
    return Value;
}

bool Bool(const TSharedPtr<FJsonObject>& Object, const TCHAR* Key)
{
    bool Value = false;
    if (Object.IsValid()) { Object->TryGetBoolField(Key, Value); }
    return Value;
}

TSharedPtr<FJsonObject> Obj(const TSharedPtr<FJsonObject>& Object, const TCHAR* Key)
{
    const TSharedPtr<FJsonObject>* Value = nullptr;
    if (Object.IsValid() && Object->TryGetObjectField(Key, Value) && Value) { return *Value; }
    return nullptr;
}

const TArray<TSharedPtr<FJsonValue>>& Arr(const TSharedPtr<FJsonObject>& Object, const TCHAR* Key)
{
    static const TArray<TSharedPtr<FJsonValue>> Empty;
    const TArray<TSharedPtr<FJsonValue>>* Value = nullptr;
    if (Object.IsValid() && Object->TryGetArrayField(Key, Value) && Value) { return *Value; }
    return Empty;
}
}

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

        FGlobalTabmanager::Get()->RegisterNomadTabSpawner(TabName, FOnSpawnTab::CreateRaw(this, &FGameDevLearningHelper::SpawnTab))
            .SetDisplayName(LOCTEXT("TabTitle", "Game Dev Learning"))
            .SetMenuType(ETabSpawnerMenuType::Hidden);

        UToolMenus::RegisterStartupCallback(FSimpleMulticastDelegate::FDelegate::CreateRaw(this, &FGameDevLearningHelper::RegisterMenus));
        TickHandle = FTSTicker::GetCoreTicker().AddTicker(FTickerDelegate::CreateRaw(this, &FGameDevLearningHelper::Tick), 3.0f);
    }

    void ShutdownModule() override
    {
        FTSTicker::GetCoreTicker().RemoveTicker(TickHandle);
        if (Pending.IsValid())
        {
            Pending->OnProcessRequestComplete().Unbind();
            Pending->CancelRequest();
            Pending.Reset();
        }
        if (UObjectInitialized())
        {
            UToolMenus::UnRegisterStartupCallback(this);
            UToolMenus::UnregisterOwner(this);
        }
        if (FSlateApplication::IsInitialized())
        {
            FGlobalTabmanager::Get()->UnregisterNomadTabSpawner(TabName);
        }
        if (Command) { IConsoleManager::Get().UnregisterConsoleObject(Command); }
    }

private:
    void RegisterMenus()
    {
        FToolMenuOwnerScoped Owner(this);
        UToolMenu* Menu = UToolMenus::Get()->ExtendMenu(TEXT("LevelEditor.MainMenu.Window"));
        FToolMenuSection& Section = Menu->FindOrAddSection(TEXT("GameDevLearning"));
        Section.AddMenuEntry(
            TEXT("OpenGameDevLearning"),
            LOCTEXT("MenuLabel", "Game Dev Learning"),
            LOCTEXT("MenuTip", "Your Game Dev Learning progress and the current task's steps."),
            FSlateIcon(),
            FUIAction(FExecuteAction::CreateLambda([] { FGlobalTabmanager::Get()->TryInvokeTab(TabName); })));
    }

    TSharedRef<SDockTab> SpawnTab(const FSpawnTabArgs&)
    {
        TSharedRef<SVerticalBox> Box = SNew(SVerticalBox);
        Content = Box;
        TSharedRef<SDockTab> Tab = SNew(SDockTab)
            .TabRole(ETabRole::NomadTab)
            [
                SNew(SScrollBox)
                + SScrollBox::Slot().Padding(12.0f)
                [
                    Box
                ]
            ];
        Rebuild();
        return Tab;
    }

    bool LoadConnection()
    {
        const FString Home = FPlatformMisc::GetEnvironmentVariable(PLATFORM_WINDOWS ? TEXT("USERPROFILE") : TEXT("HOME"));
        if (Home.IsEmpty()) { return false; }
        FString Text;
        if (!FFileHelper::LoadFileToString(Text, *FPaths::Combine(Home, TEXT(".gamedevlearning"), TEXT("engine-bridge.json"))))
        {
            return false;
        }
        TSharedPtr<FJsonObject> Json;
        const TSharedRef<TJsonReader<>> Reader = TJsonReaderFactory<>::Create(Text);
        if (!FJsonSerializer::Deserialize(Reader, Json) || !Json.IsValid()) { return false; }
        Port = Int(Json, TEXT("port"));
        Token = Str(Json, TEXT("token"));
        return Port > 0 && !Token.IsEmpty();
    }

    FString Url(const TCHAR* Path) const
    {
        return FString::Printf(TEXT("http://127.0.0.1:%d%s?engine=unreal&project=%s"),
            Port, Path, *FGenericPlatformHttp::UrlEncode(FApp::GetProjectName()));
    }

    bool Tick(float)
    {
        if (Pending.IsValid()) { return true; }
        if (!LoadConnection())
        {
            SetStatus(false, TEXT("Open the Game Dev Learning app on this computer."));
            return true;
        }
        TSharedRef<IHttpRequest, ESPMode::ThreadSafe> Request = FHttpModule::Get().CreateRequest();
        Request->SetURL(Url(TEXT("/v1/snapshot")));
        Request->SetVerb(TEXT("GET"));
        Request->SetHeader(TEXT("Authorization"), TEXT("Bearer ") + Token);
        Request->SetTimeout(4.0f);
        Request->OnProcessRequestComplete().BindRaw(this, &FGameDevLearningHelper::OnSnapshot);
        Pending = Request;
        Request->ProcessRequest();
        return true;
    }

    void OnSnapshot(FHttpRequestPtr, FHttpResponsePtr Response, bool bConnected)
    {
        Pending.Reset();
        if (!bConnected || !Response.IsValid())
        {
            SetStatus(false, TEXT("Open the Game Dev Learning app on this computer."));
            return;
        }
        const int32 Code = Response->GetResponseCode();
        if (Code == 401 || Code == 403)
        {
            SetStatus(false, TEXT("The app did not accept this plugin. Restart the app, or reinstall the plugin from Engine Connect."));
            return;
        }
        TSharedPtr<FJsonObject> Json;
        const TSharedRef<TJsonReader<>> Reader = TJsonReaderFactory<>::Create(Response->GetContentAsString());
        if (Code != 200 || !FJsonSerializer::Deserialize(Reader, Json) || !Json.IsValid())
        {
            SetStatus(false, TEXT("Unexpected reply from the Game Dev Learning app."));
            return;
        }
        const FString Body = Response->GetContentAsString();
        const bool bChanged = !bConnectedToApp || Body != LastBody;
        LastBody = Body;
        Snapshot = Json;
        if (bChanged) { SetStatus(true, TEXT("Connected to Game Dev Learning")); }
        bool bShown = false;
        GConfig->GetBool(TEXT("GameDevLearning"), TEXT("WindowShown"), bShown, GEditorPerProjectIni);
        if (!bShown)
        {
            GConfig->SetBool(TEXT("GameDevLearning"), TEXT("WindowShown"), true, GEditorPerProjectIni);
            GConfig->Flush(false, GEditorPerProjectIni);
            FGlobalTabmanager::Get()->TryInvokeTab(TabName);
        }
    }

    void SendCheck(const FString& Item, int32 Step, bool bChecked)
    {
        if (!LoadConnection()) { return; }
        TSharedRef<FJsonObject> Body = MakeShared<FJsonObject>();
        Body->SetStringField(TEXT("item"), Item);
        Body->SetNumberField(TEXT("step"), Step);
        Body->SetBoolField(TEXT("checked"), bChecked);
        FString Text;
        const TSharedRef<TJsonWriter<>> Writer = TJsonWriterFactory<>::Create(&Text);
        FJsonSerializer::Serialize(Body, Writer);
        TSharedRef<IHttpRequest, ESPMode::ThreadSafe> Request = FHttpModule::Get().CreateRequest();
        Request->SetURL(Url(TEXT("/v1/check")));
        Request->SetVerb(TEXT("POST"));
        Request->SetHeader(TEXT("Authorization"), TEXT("Bearer ") + Token);
        Request->SetHeader(TEXT("Content-Type"), TEXT("application/json"));
        Request->SetContentAsString(Text);
        Request->SetTimeout(4.0f);
        Request->ProcessRequest();
    }

    void SetStatus(bool bNowConnected, const FString& Message)
    {
        if (bConnectedToApp == bNowConnected && Status == Message && !bNowConnected) { return; }
        if (!bNowConnected) { LastBody.Reset(); }
        bConnectedToApp = bNowConnected;
        Status = Message;
        Rebuild();
    }

    void AddText(const TSharedRef<SVerticalBox>& Box, const FString& Text, int32 Size = 10, bool bBold = false)
    {
        if (Text.IsEmpty()) { return; }
        Box->AddSlot().AutoHeight().Padding(0.0f, 2.0f)
        [
            SNew(STextBlock)
            .Text(FText::FromString(Text))
            .AutoWrapText(true)
            .Font(FCoreStyle::GetDefaultFontStyle(bBold ? "Bold" : "Regular", Size))
        ];
    }

    void AddSection(const TSharedRef<SVerticalBox>& Box, const FString& Title)
    {
        Box->AddSlot().AutoHeight().Padding(0.0f, 12.0f, 0.0f, 4.0f)
        [
            SNew(STextBlock).Text(FText::FromString(Title)).Font(FCoreStyle::GetDefaultFontStyle("Bold", 11))
        ];
    }

    void Rebuild()
    {
        const TSharedPtr<SVerticalBox> Box = Content.Pin();
        if (!Box.IsValid()) { return; }
        Box->ClearChildren();
        const TSharedRef<SVerticalBox> Root = Box.ToSharedRef();
        AddText(Root, bConnectedToApp ? TEXT("\u25CF Connected") : TEXT("\u25CB Not connected"), 9);
        if (!bConnectedToApp || !Snapshot.IsValid())
        {
            AddText(Root, Status);
            return;
        }
        const TSharedPtr<FJsonObject> Learner = Obj(Snapshot, TEXT("learner"));
        const TSharedPtr<FJsonObject> Progress = Obj(Snapshot, TEXT("progress"));
        AddText(Root, Str(Learner, TEXT("name")) + TEXT(" \u00B7 ") + Str(Learner, TEXT("plan")), 13, true);
        AddText(Root, FString::Printf(TEXT("Level %d \u00B7 %d XP \u00B7 %d gems"),
            Int(Learner, TEXT("level")), Int(Learner, TEXT("xp")), Int(Learner, TEXT("gems"))));
        const int32 Total = Int(Progress, TEXT("tasksTotal"));
        if (Total > 0)
        {
            const int32 Passed = Int(Progress, TEXT("tasksPassed"));
            Root->AddSlot().AutoHeight().Padding(0.0f, 6.0f, 0.0f, 2.0f)
            [
                SNew(SProgressBar).Percent(TOptional<float>(static_cast<float>(Passed) / Total))
            ];
            AddText(Root, FString::Printf(TEXT("%d of %d tasks passed \u00B7 %d of %d glossary terms learned"),
                Passed, Total, Int(Progress, TEXT("termsLearned")), Int(Progress, TEXT("termsTotal"))), 9);
        }
        if (!Bool(Learner, TEXT("allowed")))
        {
            AddText(Root, TEXT("Your steps appear here with Learner Plus or Creator Tier. Upgrade in the app under Creator Tier."));
            return;
        }
        const TSharedPtr<FJsonObject> Task = Obj(Snapshot, TEXT("task"));
        if (!Task.IsValid() || Str(Task, TEXT("id")).IsEmpty())
        {
            AddText(Root, TEXT("Open a tutorial task, chapter step or glossary term in the app. It appears here."));
            return;
        }
        const FString Item = Str(Task, TEXT("id"));
        AddText(Root, Str(Task, TEXT("title")) + (Bool(Task, TEXT("passed")) ? TEXT("  \u2713 Passed") : TEXT("")), 13, true);

        AddSection(Root, TEXT("\u2460 What to do"));
        AddText(Root, Str(Task, TEXT("goal")));
        const FString Result = Str(Task, TEXT("result"));
        if (!Result.IsEmpty()) { AddText(Root, TEXT("End result: ") + Result); }

        AddSection(Root, TEXT("\u2461 Where to find it"));
        const bool bAvailable = Bool(Task, TEXT("available"));
        if (!bAvailable) { AddText(Root, TEXT("Unreal has no direct equivalent.")); }
        AddText(Root, Str(Task, TEXT("name")), 10, true);
        const FString Panel = Str(Task, TEXT("panel"));
        if (!Panel.IsEmpty()) { AddText(Root, TEXT("Panel: ") + Panel); }
        bool bFirst = true;
        for (const TSharedPtr<FJsonValue>& Trail : Arr(Task, TEXT("trails")))
        {
            AddText(Root, (bFirst ? TEXT("") : TEXT("then ")) + Trail->AsString());
            bFirst = false;
        }
        AddText(Root, Str(Task, TEXT("note")));
        if (Bool(Task, TEXT("unverified")))
        {
            AddText(Root, TEXT("\u26A0 Check in your version: this location has not been confirmed in every Unreal release."), 9);
        }

        AddSection(Root, TEXT("\u2462 How to do it"));
        for (const TSharedPtr<FJsonValue>& Value : Arr(Task, TEXT("steps")))
        {
            const TSharedPtr<FJsonObject> Step = Value->AsObject();
            if (!Step.IsValid()) { continue; }
            const int32 Index = Int(Step, TEXT("index"));
            const FString Code = Str(Step, TEXT("code"));
            const TSharedRef<SVerticalBox> Card = SNew(SVerticalBox);
            Card->AddSlot().AutoHeight()
            [
                SNew(SCheckBox)
                .IsChecked(Bool(Step, TEXT("checked")) ? ECheckBoxState::Checked : ECheckBoxState::Unchecked)
                .OnCheckStateChanged_Lambda([this, Item, Index](ECheckBoxState State)
                {
                    SendCheck(Item, Index, State == ECheckBoxState::Checked);
                })
                [
                    SNew(STextBlock)
                    .Text(FText::FromString(FString::Printf(TEXT("%d. %s"), Index + 1, *Str(Step, TEXT("text")))))
                    .AutoWrapText(true)
                ]
            ];
            const FString Location = Str(Step, TEXT("location"));
            if (!Location.IsEmpty()) { AddText(Card, TEXT("Where: ") + Location, 9); }
            if (!Code.IsEmpty())
            {
                Card->AddSlot().AutoHeight().Padding(0.0f, 4.0f)
                [
                    SNew(STextBlock).Text(FText::FromString(Code)).AutoWrapText(true).Font(FCoreStyle::GetDefaultFontStyle("Mono", 9))
                ];
                Card->AddSlot().AutoHeight().HAlign(HAlign_Left)
                [
                    SNew(SButton)
                    .Text(LOCTEXT("CopyCode", "Copy code"))
                    .OnClicked_Lambda([Code]()
                    {
                        FPlatformApplicationMisc::ClipboardCopy(*Code);
                        return FReply::Handled();
                    })
                ];
            }
            const FString See = Str(Step, TEXT("see"));
            if (!See.IsEmpty()) { AddText(Card, TEXT("\u2713 ") + See, 9); }
            Root->AddSlot().AutoHeight().Padding(0.0f, 4.0f)
            [
                SNew(SBorder).Padding(8.0f)[ Card ]
            ];
        }
        const FString Check = Str(Task, TEXT("check"));
        if (!Check.IsEmpty()) { AddText(Root, TEXT("\u2713 You should now see: ") + Check); }
        const TArray<TSharedPtr<FJsonValue>>& Mistakes = Arr(Task, TEXT("mistakes"));
        if (Mistakes.Num() > 0)
        {
            AddText(Root, TEXT("Common mistakes"), 10, true);
            for (const TSharedPtr<FJsonValue>& Value : Mistakes)
            {
                const TSharedPtr<FJsonObject> Mistake = Value->AsObject();
                AddText(Root, TEXT("\u2022 ") + Str(Mistake, TEXT("problem")) + TEXT(" \u2192 ") + Str(Mistake, TEXT("fix")));
            }
        }

        AddSection(Root, TEXT("\u2463 Questions"));
        AddText(Root, Bool(Task, TEXT("passed"))
            ? TEXT("Passed. Open the next task in the app.")
            : TEXT("Answer the questions in the Game Dev Learning app when your steps are done."));
    }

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
    FTSTicker::FDelegateHandle TickHandle;
    TSharedPtr<IHttpRequest, ESPMode::ThreadSafe> Pending;
    TWeakPtr<SVerticalBox> Content;
    TSharedPtr<FJsonObject> Snapshot;
    FString Token;
    FString LastBody;
    FString Status = TEXT("Looking for Game Dev Learning\u2026");
    int32 Port = 0;
    bool bConnectedToApp = false;
};

#undef LOCTEXT_NAMESPACE

IMPLEMENT_MODULE(FGameDevLearningHelper, GameDevLearningHelper)
