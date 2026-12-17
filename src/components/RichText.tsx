// Renders coach text: fenced code blocks become code panels, everything else
// stays as plain paragraphs with line breaks preserved.
export function RichText({ text }: { text: string }) {
  const parts = text.split(/```([a-zA-Z0-9+#-]*)\n?([\s\S]*?)```/g);
  const nodes = [];
  for (let i = 0; i < parts.length; i += 3) {
    const prose = parts[i]?.trim();
    if (prose) {
      nodes.push(
        <p key={`p${i}`} className="text-[15px] text-slate-800 leading-relaxed whitespace-pre-wrap">
          {prose}
        </p>
      );
    }
    const code = parts[i + 2];
    if (code !== undefined) {
      nodes.push(
        <div key={`c${i}`} className="rounded-lg overflow-hidden border border-slate-800">
          {parts[i + 1] && (
            <div className="px-3 py-1 bg-slate-800 text-[11px] font-mono text-slate-300">{parts[i + 1]}</div>
          )}
          <pre className="p-3.5 bg-slate-900 text-slate-100 text-xs sm:text-[13px] leading-relaxed overflow-x-auto font-mono">
            <code>{code.replace(/\n$/, '')}</code>
          </pre>
        </div>
      );
    }
  }
  return <div className="space-y-2.5">{nodes}</div>;
}
