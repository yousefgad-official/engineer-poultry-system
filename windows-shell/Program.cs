using System;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace EngineerPoultrySystem
{
    internal static class Program
    {
        private const string AppTitle = "المهندس للإنتاج الداجني";

        [STAThread]
        private static int Main(string[] args)
        {
            bool selfTest = args.Any(a => a.Equals("--selftest", StringComparison.OrdinalIgnoreCase));
            bool verify = args.Any(a => a.Equals("--verify", StringComparison.OrdinalIgnoreCase));
            string resultPath = GetArgValue(args, "--out");

            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);

            try
            {
                return Run(selfTest, verify, resultPath).GetAwaiter().GetResult();
            }
            catch (Exception ex)
            {
                WriteResult(resultPath, "ERROR " + ex.GetType().Name + ": " + ex.Message);
                if (!selfTest && !verify)
                {
                    MessageBox.Show(
                        "تعذر تشغيل التطبيق.\n\n" + ex.Message +
                        "\n\nإذا كانت المشكلة متعلقة بمكوّن WebView2 فيرجى تثبيت \"Microsoft Edge WebView2 Runtime\" من موقع مايكروسوفت.",
                        AppTitle, MessageBoxButtons.OK, MessageBoxIcon.Error);
                }
                return 2;
            }
        }

        private static async Task<int> Run(bool selfTest, bool verify, string resultPath)
        {
            var appDir = AppDomain.CurrentDomain.BaseDirectory;
            var indexPath = Path.Combine(appDir, "app", "index.html");
            if (!File.Exists(indexPath))
            {
                WriteResult(resultPath, "ERROR missing " + indexPath);
                return 3;
            }

            // بيانات التطبيق (localStorage) تُحفظ في مجلد المستخدم
            var userDataFolder = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "EngineerPoultrySystem", "WebView2");
            Directory.CreateDirectory(userDataFolder);

            var form = new Form
            {
                Text = AppTitle,
                Width = 1280,
                Height = 850,
                MinimumSize = new Size(900, 600),
                StartPosition = FormStartPosition.CenterScreen,
                BackColor = Color.FromArgb(243, 244, 246),
                Icon = LoadIcon(appDir)
            };

            var web = new WebView2 { Dock = DockStyle.Fill };
            form.Controls.Add(web);

            var options = new CoreWebView2EnvironmentOptions("--disable-gpu --no-sandbox --disable-features=RendererCodeIntegrity");
            var env = await CoreWebView2Environment.CreateAsync(null, userDataFolder, options);
            await web.EnsureCoreWebView2Async(env);

            // فتح أي رابط خارجي في المتصفح الافتراضي
            web.CoreWebView2.NewWindowRequested += (s, e) =>
            {
                e.Handled = true;
                OpenExternal(e.Uri);
            };
            web.CoreWebView2.NavigationStarting += (s, e) =>
            {
                if (e.Uri != null && (e.Uri.StartsWith("http://") || e.Uri.StartsWith("https://")))
                {
                    e.Cancel = true;
                    OpenExternal(e.Uri);
                }
            };
            web.CoreWebView2.Settings.AreDevToolsEnabled = false;
            web.CoreWebView2.Settings.AreDefaultContextMenusEnabled = false;
            web.CoreWebView2.Settings.IsStatusBarEnabled = false;

            if (selfTest || verify)
            {
                int exitCode = 1;
                var watchdog = new System.Windows.Forms.Timer { Interval = 60000 };
                watchdog.Tick += (ws, we) =>
                {
                    watchdog.Stop();
                    WriteResult(resultPath, "TIMEOUT self test did not finish in 60s (headless session?)");
                    try { form.Close(); } catch { }
                };
                watchdog.Start();
                form.Shown += async (s, e) =>
                {
                    try
                    {
                        web.Source = new Uri(indexPath);
                        await Task.Delay(4000);

                        if (verify)
                        {
                            var check = await web.ExecuteScriptAsync(
                                "(async () => { const r = await window.ipcRenderer.invoke('getCustomers'); " +
                                "return JSON.stringify({ count: (r.customers||[]).length, title: document.title }); })()");
                            var text = Unquote(check);
                            WriteResult(resultPath, "VERIFY " + text);
                            exitCode = ExtractNumber(text, "count") > 0 ? 0 : 5;
                        }
                        else
                        {
                            var probe = await web.ExecuteScriptAsync(
                                "(async () => { " +
                                "  const bodyLen = document.body ? document.body.innerText.length : 0; " +
                                "  const hasLogin = !!document.getElementById('username'); " +
                                "  sessionStorage.setItem('currentUser', JSON.stringify({id:1,username:'admin',fullName:'مدير النظام'})); " +
                                "  const add = await window.ipcRenderer.invoke('addCustomer', {name:'SELFTEST-CUSTOMER', active:true, phone:'000'}); " +
                                "  const list = await window.ipcRenderer.invoke('getCustomers'); " +
                                "  return JSON.stringify({ ok: add.success, bodyLen: bodyLen, hasLogin: hasLogin, count: (list.customers||[]).length, title: document.title }); " +
                                "})()");
                            var result = Unquote(probe);
                            WriteResult(resultPath, "SELFTEST " + result);
                            exitCode = (ExtractNumber(result, "bodyLen") > 100 && ExtractNumber(result, "count") > 0) ? 0 : 6;
                        }
                    }
                    catch (Exception ex)
                    {
                        WriteResult(resultPath, "ERROR " + ex.GetType().Name + ": " + ex.Message);
                        exitCode = 7;
                    }
                    finally
                    {
                        watchdog.Stop();
                        form.Close();
                    }
                };

                Application.Run(form);
                return exitCode;
            }

            web.Source = new Uri(indexPath);
            Application.Run(form);
            return 0;
        }

        private static string Unquote(string json)
        {
            if (string.IsNullOrEmpty(json)) return "";
            var s = json.Trim();
            if (s.Length >= 2 && s[0] == '"' && s[s.Length - 1] == '"')
            {
                s = s.Substring(1, s.Length - 2);
                s = s.Replace("\\\"", "\"").Replace("\\\\", "\\").Replace("\\n", " ").Replace("\\r", " ");
            }
            return s;
        }

        private static int ExtractNumber(string json, string key)
        {
            var marker = "\"" + key + "\":";
            var i = json.IndexOf(marker, StringComparison.Ordinal);
            if (i < 0) return -1;
            i += marker.Length;
            var sb = new StringBuilder();
            while (i < json.Length && (char.IsDigit(json[i]) || json[i] == '-'))
            {
                sb.Append(json[i]);
                i++;
            }
            return sb.Length > 0 && int.TryParse(sb.ToString(), out var v) ? v : -1;
        }

        private static void WriteResult(string path, string text)
        {
            try
            {
                Console.WriteLine(text);
                if (!string.IsNullOrEmpty(path))
                {
                    File.WriteAllText(path, text, Encoding.UTF8);
                }
            }
            catch { }
        }

        private static string GetArgValue(string[] args, string name)
        {
            for (int i = 0; i < args.Length - 1; i++)
            {
                if (args[i].Equals(name, StringComparison.OrdinalIgnoreCase)) return args[i + 1];
            }
            return null;
        }

        private static Icon LoadIcon(string appDir)
        {
            try
            {
                var p = Path.Combine(appDir, "icon.ico");
                return File.Exists(p) ? new Icon(p) : null;
            }
            catch { return null; }
        }

        private static void OpenExternal(string url)
        {
            try { System.Diagnostics.Process.Start(url); } catch { }
        }
    }
}
