export async function compressPrint(file: File, maxWidth = 900, quality = 0.65): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxWidth / bitmap.width);
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Falha ao inicializar compressão');

  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const tryEncode = (mime: string) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, mime, quality));

  const webp = await tryEncode('image/webp');
  if (webp && webp.size > 0) return webp;

  const jpeg = await tryEncode('image/jpeg');
  if (!jpeg) throw new Error('Não foi possível comprimir a imagem');
  return jpeg;
}