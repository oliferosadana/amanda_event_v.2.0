/**
 * Captures an HTML section element as a 2x-DPI PNG and copies it to the clipboard
 * so it can be pasted directly into WhatsApp, PowerPoint, Word, etc.
 * Falls back to downloading a PNG file if the browser blocks clipboard image writes.
 */
function collectDocumentStyles(): string {
  const cssTexts: string[] = [];
  for (let i = 0; i < document.styleSheets.length; i++) {
    const sheet = document.styleSheets[i];
    try {
      const rules = sheet.cssRules;
      if (rules) {
        let block = '';
        for (let j = 0; j < rules.length; j++) {
          block += rules[j].cssText + '\n';
        }
        cssTexts.push(block);
      }
    } catch {
      // Skip cross-origin stylesheets if inaccessible
    }
  }
  return cssTexts.join('\n');
}

export async function copySectionAsImage(
  element: HTMLElement | null,
  filename = 'grafik-aktivasi'
): Promise<'copied' | 'downloaded' | 'failed'> {
  if (!element) return 'failed';

  try {
    const rect = element.getBoundingClientRect();
    const width = Math.ceil(rect.width);
    const height = Math.ceil(rect.height);
    if (width <= 0 || height <= 0) return 'failed';

    const clone = element.cloneNode(true) as HTMLElement;
    clone.querySelectorAll('[data-no-capture="true"]').forEach(el => el.remove());

    // Ensure root clone fills exact measured box without outer margins
    clone.style.margin = '0';
    clone.style.width = `${width}px`;
    clone.style.boxSizing = 'border-box';

    // Sync select values so selected option text renders accurately in cloned DOM
    const origSelects = element.querySelectorAll('select');
    const cloneSelects = clone.querySelectorAll('select');
    origSelects.forEach((orig, idx) => {
      const target = cloneSelects[idx];
      if (!target) return;
      const selectedOption = orig.options[orig.selectedIndex];
      if (selectedOption) {
        Array.from(target.options).forEach(opt => {
          if (opt.value === selectedOption.value) {
            opt.setAttribute('selected', 'selected');
          } else {
            opt.removeAttribute('selected');
          }
        });
      }
    });

    const styles = collectDocumentStyles();
    const wrapper = document.createElement('div');
    wrapper.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
    wrapper.style.width = `${width}px`;
    wrapper.style.height = `${height}px`;
    wrapper.style.background = '#FFFFFF';
    wrapper.style.fontFamily = window.getComputedStyle(document.body).fontFamily || 'sans-serif';

    const styleEl = document.createElement('style');
    styleEl.textContent = styles;
    wrapper.appendChild(styleEl);
    wrapper.appendChild(clone);

    const serialized = new XMLSerializer().serializeToString(wrapper);
    const svgString = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><foreignObject width="100%" height="100%">${serialized}</foreignObject></svg>`;
    const svgUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgString)}`;

    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = err => reject(err);
      image.src = svgUrl;
    });

    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) return 'failed';

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.scale(scale, scale);
    ctx.drawImage(img, 0, 0, width, height);

    const pngBlob = await new Promise<Blob | null>(resolve =>
      canvas.toBlob(blob => resolve(blob), 'image/png')
    );
    if (!pngBlob) return 'failed';

    // Prefer clipboard image write so user can directly Ctrl+V / Paste
    if (navigator.clipboard && typeof ClipboardItem !== 'undefined') {
      try {
        await navigator.clipboard.write([
          new ClipboardItem({ 'image/png': pngBlob })
        ]);
        return 'copied';
      } catch {
        // Fall through to download
      }
    }

    const url = URL.createObjectURL(pngBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filename}-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return 'downloaded';
  } catch (err) {
    console.error('copySectionAsImage error:', err);
    return 'failed';
  }
}
