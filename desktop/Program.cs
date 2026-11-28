using System.Diagnostics;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text.Json;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace RepoRadar;

internal static class Program
{
    [STAThread]
    private static int Main(string[] args)
    {
        ApplicationConfiguration.Initialize();
        using var form = new MainForm(args.Contains("--smoke-test"));
        Application.Run(form);
        return form.ExitCode;
    }
}

/// <summary>
/// Thin native shell. The whole interface lives in ui/ (HTML, CSS, JS) and is shown in WebView2.
/// The shell only owns the window, locks navigation to the bundled interface and opens a few
/// trusted links in the default browser.
/// </summary>
internal sealed class MainForm : Form
{
    private const string Host = "reporadar.example";
    private static readonly HashSet<string> AllowedHosts = new(StringComparer.OrdinalIgnoreCase)
    {
        "github.com", "www.github.com", "peteroxhka.github.io"
    };
    private static readonly bool SystemIsDark = IsSystemDark();

    private readonly bool smoke;
    private readonly WebView2 web = new()
    {
        Dock = DockStyle.Fill,
        DefaultBackgroundColor = SystemIsDark ? Color.FromArgb(15, 17, 20) : Color.FromArgb(244, 246, 250)
    };
    private readonly System.Windows.Forms.Timer watchdog = new() { Interval = 90_000 };
    private bool finished;

    internal int ExitCode { get; private set; }

    internal MainForm(bool smoke)
    {
        this.smoke = smoke;
        Text = "Repo Radar";
        ClientSize = new Size(1280, 820);
        MinimumSize = new Size(900, 560);
        StartPosition = FormStartPosition.CenterScreen;
        BackColor = SystemIsDark ? Color.FromArgb(15, 17, 20) : Color.FromArgb(244, 246, 250);
        Controls.Add(web);
        HandleCreated += (_, _) => UseDarkTitleBar();
        Shown += async (_, _) => await StartAsync();
        watchdog.Tick += (_, _) => Fail("Timed out waiting for the catalog.");
        FormClosed += (_, _) => watchdog.Dispose();
    }

    private async Task StartAsync()
    {
        try
        {
            var root = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "RepoRadar");
            var uiFolder = ExtractInterface(Path.Combine(root, "ui"));
            var environment = await CoreWebView2Environment.CreateAsync(null, Path.Combine(root, "WebView2"));
            await web.EnsureCoreWebView2Async(environment);
            ConfigureBrowser(web.CoreWebView2, uiFolder);
            if (smoke) watchdog.Start();
            web.CoreWebView2.Navigate($"https://{Host}/index.html" + (smoke ? "?smoke=1" : ""));
        }
        catch (WebView2RuntimeNotFoundException)
        {
            Fail("Для работы Repo Radar нужен Microsoft Edge WebView2 Runtime.\n" +
                 "Скачайте его с https://developer.microsoft.com/microsoft-edge/webview2/ и запустите приложение снова.", 3);
        }
        catch (Exception error)
        {
            Fail(error.ToString());
        }
    }

    private static string ExtractInterface(string folder)
    {
        Directory.CreateDirectory(folder);
        var assembly = Assembly.GetExecutingAssembly();
        foreach (var name in assembly.GetManifestResourceNames().Where(n => n.StartsWith("ui/", StringComparison.Ordinal)))
        {
            var target = Path.Combine(folder, name["ui/".Length..]);
            Directory.CreateDirectory(Path.GetDirectoryName(target)!);
            using var source = assembly.GetManifestResourceStream(name)!;
            using var file = File.Create(target);
            source.CopyTo(file);
        }
        return folder;
    }

    private void ConfigureBrowser(CoreWebView2 core, string uiFolder)
    {
        var settings = core.Settings;
        settings.AreDevToolsEnabled = false;
        settings.AreDefaultScriptDialogsEnabled = false;
        settings.AreBrowserAcceleratorKeysEnabled = false;
        settings.IsStatusBarEnabled = false;
        settings.IsZoomControlEnabled = false;
        settings.IsGeneralAutofillEnabled = false;
        settings.IsPasswordAutosaveEnabled = false;
        settings.IsSwipeNavigationEnabled = false;

        core.SetVirtualHostNameToFolderMapping(Host, uiFolder, CoreWebView2HostResourceAccessKind.Allow);
        core.NavigationStarting += (_, e) =>
        {
            if (IsAppUri(e.Uri)) return;
            e.Cancel = true;
            OpenExternal(e.Uri);
        };
        core.NewWindowRequested += (_, e) =>
        {
            e.Handled = true;
            OpenExternal(e.Uri);
        };
        core.WebMessageReceived += OnMessage;
    }

    private static bool IsAppUri(string value) =>
        Uri.TryCreate(value, UriKind.Absolute, out var uri) &&
        uri.Scheme == Uri.UriSchemeHttps && uri.Host.Equals(Host, StringComparison.OrdinalIgnoreCase);

    private async void OnMessage(object? sender, CoreWebView2WebMessageReceivedEventArgs e)
    {
        if (!IsAppUri(e.Source)) return;
        string? kind = null, url = null, error = null;
        var ok = false;
        try
        {
            using var document = JsonDocument.Parse(e.WebMessageAsJson);
            var root = document.RootElement;
            if (root.ValueKind != JsonValueKind.Object) return;
            if (root.TryGetProperty("type", out var type) && type.ValueKind == JsonValueKind.String) kind = type.GetString();
            if (root.TryGetProperty("url", out var link) && link.ValueKind == JsonValueKind.String) url = link.GetString();
            if (root.TryGetProperty("ok", out var flag)) ok = flag.ValueKind == JsonValueKind.True;
            if (root.TryGetProperty("error", out var text) && text.ValueKind == JsonValueKind.String) error = text.GetString();
        }
        catch (JsonException)
        {
            return;
        }

        if (kind == "open" && url is not null) OpenExternal(url);
        else if (kind == "smoke" && smoke) await FinishSmokeAsync(ok, error);
    }

    private async Task FinishSmokeAsync(bool ok, string? error)
    {
        if (finished) return;
        try
        {
            await Task.Delay(700); // let the freshly rendered cards paint before the screenshot
            var path = Path.Combine(Path.GetTempPath(), "RepoRadar-preview.png");
            await using var stream = File.Create(path);
            await web.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png, stream);
        }
        catch (Exception capture)
        {
            Fail(capture.ToString());
            return;
        }
        if (!ok)
        {
            Fail(error ?? "The catalog did not return Peteroxhka/repo-radar.", 2);
            return;
        }
        finished = true;
        ExitCode = 0;
        watchdog.Stop();
        Close();
    }

    private void Fail(string message, int code = 1)
    {
        if (finished) return;
        finished = true;
        ExitCode = code;
        watchdog.Stop();
        if (smoke) File.WriteAllText(Path.Combine(Path.GetTempPath(), "RepoRadar-smoke-error.txt"), message);
        else MessageBox.Show(this, message, "Repo Radar", MessageBoxButtons.OK, MessageBoxIcon.Error);
        Close();
    }

    private static void OpenExternal(string value)
    {
        if (!Uri.TryCreate(value, UriKind.Absolute, out var uri) || uri.Scheme != Uri.UriSchemeHttps ||
            uri.UserInfo.Length != 0 || !AllowedHosts.Contains(uri.Host)) return;
        try { Process.Start(new ProcessStartInfo(uri.AbsoluteUri) { UseShellExecute = true }); }
        catch (System.ComponentModel.Win32Exception) { /* no default browser available */ }
    }

    private static bool IsSystemDark()
    {
        try
        {
            var value = Microsoft.Win32.Registry.GetValue(
                @"HKEY_CURRENT_USER\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize", "AppsUseLightTheme", 1);
            return value is int light && light == 0;
        }
        catch (Exception) { return true; }
    }

    [DllImport("dwmapi.dll")]
    private static extern int DwmSetWindowAttribute(IntPtr hwnd, int attribute, ref int value, int size);

    private void UseDarkTitleBar()
    {
        try
        {
            var dark = SystemIsDark ? 1 : 0;
            DwmSetWindowAttribute(Handle, 20, ref dark, sizeof(int)); // DWMWA_USE_IMMERSIVE_DARK_MODE
        }
        catch (Exception) { /* older Windows builds ignore the attribute */ }
    }
}
