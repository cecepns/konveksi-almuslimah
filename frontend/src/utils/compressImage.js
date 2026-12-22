import Compressor from 'compressorjs';

export const compressImageFile = (file, options = {}) =>
  new Promise((resolve) => {
    if (!file || !file.type?.startsWith('image/')) {
      resolve(file);
      return;
    }

    new Compressor(file, {
      quality: options.quality ?? 0.72,
      maxWidth: options.maxWidth ?? 1600,
      maxHeight: options.maxHeight ?? 1600,
      convertSize: 1000000, // Convert PNG > 1MB to JPEG for smaller size
      success(result) {
        const ext = result.type === 'image/png' ? '.png' : '.jpg';
        const baseName = file.name.replace(/\.[^/.]+$/, '');
        const compressedFile = new File([result], `${baseName}${ext}`, {
          type: result.type || 'image/jpeg',
          lastModified: Date.now(),
        });
        resolve(compressedFile);
      },
      error() {
        // Fallback to original file if compression fails
        resolve(file);
      },
    });
  });
