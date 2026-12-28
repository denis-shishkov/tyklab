import SwiftUI
import WebKit
import UniformTypeIdentifiers

@main
struct TykLabApp: App {
    var body: some Scene {
        WindowGroup {
            LabHost()
                .background(Color(red: 9/255, green: 14/255, blue: 25/255).ignoresSafeArea())
                .preferredColorScheme(.dark)
        }
    }
}

private struct LabHost: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> LabController { LabController() }
    func updateUIViewController(_ controller: LabController, context: Context) {}
}

// WKUserContentController retains its handlers, so use a separate weak relay.
private final class ShareRelay: NSObject, WKScriptMessageHandler {
    weak var owner: LabController?
    func userContentController(_ userContentController: WKUserContentController,
                               didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, let text = message.body as? String else { return }
        switch message.name {
        case "shareLab" where text.hasPrefix("ТыкЛаб · ") && text.count < 4096:
            owner?.share(text)
        case "photoLab" where text.hasPrefix("iVBORw0KGgo") && text.utf8.count < 12_000_000:
            if let data = Data(base64Encoded: text), let photo = UIImage(data: data) { owner?.share(photo) }
        case "videoLab":
            if let player = LessonPlayer(text), owner?.presentedViewController == nil {
                owner?.present(UINavigationController(rootViewController: player), animated: true)
            }
        case "onlineLab":
            guard text.range(of: "^https://tyklab[.]ru/([a-z0-9-]+/)+$", options: .regularExpression) != nil,
                  let url = URL(string: text) else { return }
            UIApplication.shared.open(url)
        case "slideLab": owner?.pickSlide()
        case "notebookLab" where text.utf8.count < 1_500_000:
            guard let newline = text.firstIndex(of: "\n") else { return }
            let format = String(text[..<newline])
            let content = String(text[text.index(after: newline)...])
            if format == "csv", content.hasPrefix("\u{FEFF}\"№\";") {
                owner?.exportReport(content)
            } else if ["html", "print"].contains(format), content.hasPrefix("<!doctype html><html lang=\"ru\">") {
                if format == "print" { owner?.makePDF(content) }
                else { owner?.exportFile(Data(content.utf8), "html") }
            }
        case "reportLab" where text.hasPrefix("\u{FEFF}\"Участник на устройстве\"") && text.utf8.count < 6_000_000:
            owner?.exportReport(text)
        default: break
        }
    }
}

// A4 at 72 pt/in. WebKit lays out long tables across real pages.
private final class ReportPages: UIPrintPageRenderer {
    override var paperRect: CGRect { CGRect(x: 0, y: 0, width: 595, height: 842) }
    override var printableRect: CGRect { paperRect.insetBy(dx: 30, dy: 32) }
}

private final class LabController: UIViewController, WKNavigationDelegate, UIDocumentPickerDelegate {
    private let file = Bundle.main.url(forResource: "Lab", withExtension: "html", subdirectory: "Laboratory")
    private var browser: WKWebView!
    private var recoveryCount = 0

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 9/255, green: 14/255, blue: 25/255, alpha: 1)
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        let relay = ShareRelay()
        relay.owner = self
        for name in ["videoLab","shareLab","photoLab","onlineLab","slideLab","reportLab","notebookLab"] {
            config.userContentController.add(relay, name: name)
        }
        browser = WKWebView(frame: .zero, configuration: config)
        browser.navigationDelegate = self
        browser.isOpaque = false
        browser.backgroundColor = .clear
        browser.scrollView.backgroundColor = .clear
        browser.scrollView.contentInsetAdjustmentBehavior = .never
        browser.scrollView.bounces = false
        browser.scrollView.pinchGestureRecognizer?.isEnabled = false
        browser.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(browser)
        let safe = view.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            browser.leadingAnchor.constraint(equalTo: safe.leadingAnchor),
            browser.trailingAnchor.constraint(equalTo: safe.trailingAnchor),
            browser.topAnchor.constraint(equalTo: safe.topAnchor),
            browser.bottomAnchor.constraint(equalTo: safe.bottomAnchor)
        ])
        NotificationCenter.default.addObserver(self, selector: #selector(pauseExperiment),
            name: UIApplication.willResignActiveNotification, object: nil)
        openLab()
    }

    private func openLab() {
        guard let file else {
            let label = UILabel(frame: view.bounds)
            label.autoresizingMask = [.flexibleWidth, .flexibleHeight]
            label.text = "В сборке отсутствует Lab.html"
            label.textAlignment = .center
            view.addSubview(label)
            return
        }
        browser.loadFileURL(file, allowingReadAccessTo: file.deletingLastPathComponent())
    }

    @objc private func pauseExperiment() {
        browser.evaluateJavaScript("window.dispatchEvent(new Event('labpause'))", completionHandler: nil)
    }

    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        if webView === reportView {
            decisionHandler(navigationAction.request.url?.absoluteString == "about:blank" ? .allow : .cancel)
            return
        }
        guard let url = navigationAction.request.url, let file, let frame = navigationAction.targetFrame,
              url.isFileURL, url.standardizedFileURL.path == (frame.isMainFrame ? file : file.deletingLastPathComponent().appendingPathComponent("Museum.html")).standardizedFileURL.path
        else { decisionHandler(.cancel); return }
        decisionHandler(.allow)
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        if webView === reportView { reportView = nil; showExportError(); return }
        if recoveryCount < 1 { recoveryCount += 1; openLab() }
        else { showRetry() }
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!,
                 withError error: Error) {
        if webView === reportView { reportView = nil; showExportError(); return }
        if (error as NSError).code != NSURLErrorCancelled { showRetry() }
    }

    private func showRetry() {
        guard presentedViewController == nil else { return }
        let alert = UIAlertController(title: "Не удалось открыть лабораторию",
            message: "Можно загрузить опыты заново.", preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "Повторить", style: .default) { [weak self] _ in
            self?.recoveryCount = 0
            self?.openLab()
        })
        present(alert, animated: true)
    }

    func pickSlide() {
        guard presentedViewController == nil else { return }
        let picker = UIDocumentPickerViewController(forOpeningContentTypes: [.jpeg, .png, .webP], asCopy: false)
        picker.delegate = self
        present(picker, animated: true)
    }

    func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
        guard let url = urls.first else { return }
        let scoped = url.startAccessingSecurityScopedResource()
        defer { if scoped { url.stopAccessingSecurityScopedResource() } }
        guard let info = try? url.resourceValues(forKeys: [.fileSizeKey, .contentTypeKey]),
              let size = info.fileSize, size > 0, size <= 15*1024*1024,
              let type = info.contentType?.preferredMIMEType, ["image/jpeg","image/png","image/webp"].contains(type),
              let data = try? Data(contentsOf: url), data.count <= 15*1024*1024 else {
            browser.evaluateJavaScript("window.receiveSlide?.(null)")
            return
        }
        browser.callAsyncJavaScript("window.receiveSlide?.({data: bytes, type: mime})",
            arguments: ["bytes":data.base64EncodedString(),"mime":type], in: nil, in: .page, completionHandler: nil)
    }

    private var reportView: WKWebView?

    func makePDF(_ html: String) {
        guard reportView == nil, presentedViewController == nil else { return }
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        config.defaultWebpagePreferences.allowsContentJavaScript = false
        let paper = WKWebView(frame: CGRect(x: 0, y: 0, width: 715, height: 1037), configuration: config)
        reportView = paper
        paper.navigationDelegate = self
        paper.loadHTMLString(html, baseURL: nil)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        if webView === browser, ProcessInfo.processInfo.arguments.contains("-FiveLessons") {
            browser.evaluateJavaScript("window.startFive?.()")
            return
        }
        guard webView === reportView else { return }
        reportView = nil
        webView.layoutIfNeeded()
        let pages = ReportPages()
        pages.addPrintFormatter(webView.viewPrintFormatter(), startingAtPageAt: 0)
        let count = pages.numberOfPages
        guard count > 0 else { showExportError(); return }
        pages.prepare(forDrawingPages: NSRange(location: 0, length: count))
        let data = UIGraphicsPDFRenderer(bounds: pages.paperRect).pdfData { pdf in
            for index in 0..<count {
                pdf.beginPage()
                pages.drawPage(at: index, in: pages.paperRect)
            }
        }
        exportFile(data, "pdf")
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        if webView === reportView { reportView = nil; showExportError() }
    }

    func exportReport(_ csv: String) { exportFile(Data(csv.utf8), "csv") }

    func exportFile(_ data: Data, _ ext: String) {
        guard presentedViewController == nil else { return }
        let url = FileManager.default.temporaryDirectory
            .appendingPathComponent("TykLab-" + UUID().uuidString.prefix(8) + "." + ext)
        do {
            try data.write(to: url, options: [.atomic, .completeFileProtection])
            let sheet = UIActivityViewController(activityItems: [url], applicationActivities: nil)
            sheet.completionWithItemsHandler = { _,_,_,_ in try? FileManager.default.removeItem(at: url) }
            showSheet(sheet)
        } catch { showExportError() }
    }

    private func showExportError() {
            let alert = UIAlertController(title: "Не удалось создать отчёт", message: "Проверь свободное место и попробуй снова.", preferredStyle: .alert)
            alert.addAction(UIAlertAction(title: "Закрыть", style: .cancel))
            present(alert, animated: true)
    }

    func share(_ text: Any) {
        guard presentedViewController == nil else { return }
        let sheet = UIActivityViewController(activityItems: [text], applicationActivities: nil)
        showSheet(sheet)
    }

    private func showSheet(_ sheet: UIActivityViewController) {
        if let popover = sheet.popoverPresentationController {
            popover.sourceView = view
            popover.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1)
            popover.permittedArrowDirections = []
        }
        present(sheet, animated: true)
    }
}

// Isolated player. Never expose the local laboratory's message handlers to third parties.
private final class LessonPlayer: UIViewController, WKNavigationDelegate {
    private let clip: String
    private let offset: String
    private var screen: WKWebView?
    init?(_ key: String) {
        guard ["vaqHaBCwLOE-0","eAAYlSgWMg0-95","eAAYlSgWMg0-220",
               "PBI9RxyDpi8-420","0hFWeR8ybxs-0","CmOH3HjSQAY-0","EqpB2mqSQvY-0",
                "fIU1o0DZdQY-0","BXdP2-D8q9Q-0","u9PBBL0GZWI-0","hwSGQWhJLTY-0","v90c9j7yG6U-0",
                "JzMcIr6g6-0-0","5nNc4QZxBz0-0","ZXwVDRBLurU-0","KQCDN0DPgSo-0","uNax99dDJjE-0","25i-4tjpxcc-0",
                "vcH29Zwrj4s-42","O5uXmBXHPXo-25","_jf4TNFMBY0-0","RjinP5cVDT4-124","F4JL2vvYd8c-35"].contains(key) else { return nil }
        clip = String(key.prefix(11))
        offset = String(key.dropFirst(12))
        super.init(nibName: nil, bundle: nil)
    }
    required init?(coder: NSCoder) { return nil }
    override func viewDidLoad() {
        super.viewDidLoad()
        title = "Видеоурок"
        navigationItem.leftBarButtonItem = UIBarButtonItem(title: "К опыту", style: .plain, target: self, action: #selector(closeVideo))
        navigationItem.rightBarButtonItem = UIBarButtonItem(title: "YouTube ↗", style: .plain, target: self, action: #selector(external))
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = .all
        let browser = WKWebView(frame: .zero, configuration: config)
        screen = browser
        browser.navigationDelegate = self
        browser.translatesAutoresizingMaskIntoConstraints = false
        view.backgroundColor = .black
        browser.isOpaque = false
        view.addSubview(browser)
        let guide = view.safeAreaLayoutGuide
        NSLayoutConstraint.activate([browser.topAnchor.constraint(equalTo:guide.topAnchor),
            browser.bottomAnchor.constraint(equalTo:guide.bottomAnchor),
            browser.leadingAnchor.constraint(equalTo:guide.leadingAnchor),
            browser.trailingAnchor.constraint(equalTo:guide.trailingAnchor)])
        guard let app = Bundle.main.bundleIdentifier, let origin = URL(string:"https://\(app)/") else { return }
        let html = """
        <!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
        <style>body{display:grid;place-items:center;margin:0;height:100vh;background:#091320}iframe{border:0;width:100%;height:min(100vh,max(210px,56.25vw))}</style>
        <iframe allowfullscreen referrerpolicy="strict-origin-when-cross-origin" src="https://www.youtube-nocookie.com/embed/\(clip)?playsinline=1&amp;start=\(offset)"></iframe>
        """
        browser.loadHTMLString(html,baseURL:origin)
    }
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        let url = action.request.url
        let local = url?.host?.lowercased() == Bundle.main.bundleIdentifier?.lowercased() || url?.absoluteString == "about:blank"
        let embedded = action.targetFrame?.isMainFrame == false && url?.scheme == "https"
        decisionHandler(local || embedded ? .allow : .cancel)
    }
    @objc private func closeVideo() {screen?.pauseAllMediaPlayback();dismiss(animated:true)}
    @objc private func external() {
        if let url = URL(string:"https://www.youtube.com/watch?v=\(clip)&t=\(offset)s") {
            screen?.pauseAllMediaPlayback()
            UIApplication.shared.open(url)
        }
    }
}
