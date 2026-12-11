
export async function onRequestGet({ params, env }) {
  const id = Number(params.id);

  if (!Number.isInteger(id) || id < 1) {
    return new Response('Invalid image ID', { status: 400 });
  }

  try {
    const photo = await env.DB.prepare(
      'SELECT image, mime_type FROM photos WHERE id = ?'
    ).bind(id).first();

    if (!photo || !photo.image) {
      return new Response('Image not found', { status: 404 });
    }

    // D1 BLOB values may be returned as an ArrayBuffer or a typed array.
    // Normalize the value before sending it as an image response.
    const imageBytes = photo.image instanceof ArrayBuffer
      ? new Uint8Array(photo.image)
      : photo.image instanceof Uint8Array
        ? photo.image
        : new Uint8Array(photo.image);

    if (!imageBytes.byteLength) {
      return new Response('Image data is empty', { status: 404 });
    }

    return new Response(imageBytes, {
      headers: {
        'Content-Type': photo.mime_type || 'image/webp',
        'Content-Length': String(imageBytes.byteLength),
        'Cache-Control': 'no-store'
      }
    });
  } catch {
    return new Response('Unable to load image', { status: 500 });
  }
}
