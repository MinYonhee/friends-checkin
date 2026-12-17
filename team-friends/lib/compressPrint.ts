// src/lib/compressPrint.ts
const MAX_WIDTH = 1280;
const MAX_HEIGHT = 2200;
const TARGET_MAX_BYTES = 450 * 1024; // ~450 KB (bem abaixo do limite de 4,5 MB da Vercel)

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(
        new Error(
          'Não foi possível ler o print. Tente tirar um print comum da tela ou abrir no Chrome/Safari.'
        )
      );
    };
    img.src = url;
  });
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header.match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

function canvasToJpegBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    if (typeof canvas.toBlob === 'function') {
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(blob);
            return;
          }
          try {
            resolve(dataUrlToBlob(canvas.toDataURL('image/jpeg', quality)));
          } catch {
            reject(new Error('Falha ao comprimir o print neste navegador.'));
          }
        },
        'image/jpeg',
        quality
      );
      return;
    }

    try {
      resolve(dataUrlToBlob(canvas.toDataURL('image/jpeg', quality)));
    } catch {
      reject(new Error('Falha ao comprimir o print neste navegador.'));
    }
  });
}

export async function compressPrint(file: File): Promise<File> {
  if (file.type && !file.type.startsWith('image/')) {
    throw new Error('Envie um arquivo de imagem válido (JPG, PNG ou WebP).');
  }

  const img = await loadImage(file);
  const originalWidth = img.naturalWidth || img.width;
  const originalHeight = img.naturalHeight || img.height;

  const scale = Math.min(1, MAX_WIDTH / originalWidth, MAX_HEIGHT / originalHeight);
  let width = Math.max(1, Math.round(originalWidth * scale));
  let height = Math.max(1, Math.round(originalHeight * scale));

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Seu navegador não suportou o processamento da imagem.');
  }

  const renderAtSize = (w: number, h: number) => {
    canvas.width = w;
    canvas.height = h;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
  };

  renderAtSize(width, height);

  const qualities = [0.82, 0.7, 0.58, 0.45];
  let blob = await canvasToJpegBlob(canvas, qualities[0]);

  for (let i = 1; i < qualities.length && blob.size > TARGET_MAX_BYTES; i++) {
    blob = await canvasToJpegBlob(canvas, qualities[i]);
  }

  if (blob.size > TARGET_MAX_BYTES) {
    width = Math.max(1, Math.round(width * 0.7));
    height = Math.max(1, Math.round(height * 0.7));
    renderAtSize(width, height);
    blob = await canvasToJpegBlob(canvas, 0.55);
  }

  const baseName = file.name.replace(/\.[^/.]+$/, '') || 'print';
  return new File([blob], `${baseName}.jpg`, {
    type: 'image/jpeg',
    lastModified: Date.now(),
  });
}