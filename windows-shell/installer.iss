; ملف تثبيت نسخة ويندوز (WebView2 Shell) - نظام المهندس للإنتاج الداجني
#define AppName "المهندس للإنتاج الداجني"
#define AppExe "EngineerPoultrySystem.exe"
#define AppVersion "1.0.0"
#define AppPublisher "يوسف جاد"

[Setup]
AppId={{8E2A7C61-4C0E-4B37-9F1B-2B7C51E4A901}
AppName={#AppName}
AppVersion={#AppVersion}
AppPublisher={#AppPublisher}
DefaultDirName={localappdata}\EngineerPoultrySystem
DefaultGroupName={#AppName}
DisableProgramGroupPage=yes
OutputDir=..\dist-webview
OutputBaseFilename=EngineerPoultrySystem-Setup-{#AppVersion}
SetupIconFile=..\build\icon.ico
UninstallDisplayIcon={app}\{#AppExe}
Compression=lzma2/max
SolidCompression=yes
WizardStyle=modern
PrivilegesRequired=lowest
ArchitecturesInstallIn64BitMode=x64compatible
ArchitecturesAllowed=x64compatible
DisableWelcomePage=no

[Languages]
Name: "arabic"; MessagesFile: "compiler:Languages\Arabic.isl"

[Tasks]
Name: "desktopicon"; Description: "إنشاء أيقونة على سطح المكتب"; GroupDescription: "اختصارات:"

[Files]
Source: "..\windows-shell\bin\Release\net48\{#AppExe}"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\windows-shell\bin\Release\net48\*.dll"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\windows-shell\bin\Release\net48\runtimes\win-x64\native\WebView2Loader.dll"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\build\icon.ico"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\app\*"; DestDir: "{app}\app"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{group}\{#AppName}"; Filename: "{app}\{#AppExe}"; IconFilename: "{app}\icon.ico"
Name: "{group}\إلغاء التثبيت"; Filename: "{uninstallexe}"
Name: "{autodesktop}\{#AppName}"; Filename: "{app}\{#AppExe}"; IconFilename: "{app}\icon.ico"; Tasks: desktopicon

[Run]
Filename: "{app}\{#AppExe}"; Description: "تشغيل {#AppName}"; Flags: nowait postinstall skipifsilent

[Code]
{ التحقق من وجود مكوّن WebView2 Runtime (موجود افتراضياً في ويندوز 10/11 الحديث) }
function WebView2Installed(): Boolean;
var
  Version: String;
begin
  Result :=
    RegQueryStringValue(HKLM64, 'SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F1E7E1F9-7B7C-4F2A-8C4C-1C1A0F1E6C11}', 'pv', Version) or
    RegQueryStringValue(HKLM, 'SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F1E7E1F9-7B7C-4F2A-8C4C-1C1A0F1E6C11}', 'pv', Version) or
    RegQueryStringValue(HKCU, 'Software\Microsoft\EdgeUpdate\Clients\{F1E7E1F9-7B7C-4F2A-8C4C-1C1A0F1E6C11}', 'pv', Version);
end;

procedure InitializeWizard();
begin
  if not WebView2Installed() then
  begin
    MsgBox('قد يحتاج التطبيق إلى مكوّن "Microsoft Edge WebView2 Runtime".' + #13#10 +
           'إذا لم يفتح التطبيق، حمّل المكوّن من موقع مايكروسوفت ثم أعد التشغيل.',
           mbInformation, MB_OK);
  end;
end;
