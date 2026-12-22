import React, { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Upload, RotateCw, RefreshCw, Trash2, Loader2 } from 'lucide-react';
import { compressImageFile } from '@/utils/compressImage';

const rotateImageFile = (file) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.height;
      canvas.height = img.width;
      const ctx = canvas.getContext('2d');
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((90 * Math.PI) / 180);
      ctx.drawImage(img, -img.width / 2, -img.height / 2);
      URL.revokeObjectURL(objectUrl);
      canvas.toBlob(
        (blob) => {
          if (!blob) return reject(new Error('Gagal memproses gambar'));
          const rotatedFile = new File([blob], file.name, { type: file.type || 'image/jpeg' });
          resolve(rotatedFile);
        },
        file.type || 'image/jpeg',
        0.92
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Gagal memuat gambar'));
    };
    img.src = objectUrl;
  });

export default function UniformImageUploader({ images = [], onChange, maxFiles = 10 }) {
  const replaceInputRef = useRef(null);
  const [replaceIndex, setReplaceIndex] = useState(null);
  const [compressing, setCompressing] = useState(false);

  const handleFilesSelected = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    if (images.length + files.length > maxFiles) {
      toast.error(`Maksimal ${maxFiles} foto seragam per pesanan.`);
      return;
    }

    setCompressing(true);
    try {
      const compressedFiles = await Promise.all(files.map((file) => compressImageFile(file)));
      const newItems = compressedFiles.map((file) => ({
        id: `${Date.now()}-${Math.random()}`,
        file,
        preview: URL.createObjectURL(file),
      }));
      onChange([...images, ...newItems]);
    } finally {
      setCompressing(false);
    }
  };

  const handleRemoveImage = (idx) => {
    const target = images[idx];
    if (target?.preview) URL.revokeObjectURL(target.preview);
    onChange(images.filter((_, i) => i !== idx));
  };

  const handleRotateImage = async (idx) => {
    try {
      const item = images[idx];
      const rotatedFile = await rotateImageFile(item.file);
      const newPreview = URL.createObjectURL(rotatedFile);
      if (item.preview) URL.revokeObjectURL(item.preview);
      onChange(
        images.map((img, i) => (i === idx ? { ...img, file: rotatedFile, preview: newPreview } : img))
      );
      toast.success('Foto berhasil diputar 90°');
    } catch {
      toast.error('Gagal memutar foto.');
    }
  };

  const triggerReplaceImage = (idx) => {
    setReplaceIndex(idx);
    replaceInputRef.current?.click();
  };

  const handleReplaceFileChange = async (e) => {
    const rawFile = e.target.files?.[0];
    e.target.value = '';
    if (!rawFile || replaceIndex === null) return;
    setCompressing(true);
    try {
      const file = await compressImageFile(rawFile);
      const newPreview = URL.createObjectURL(file);
      onChange(
        images.map((img, i) => {
          if (i === replaceIndex) {
            if (img.preview) URL.revokeObjectURL(img.preview);
            return { ...img, file, preview: newPreview };
          }
          return img;
        })
      );
      toast.success('Foto berhasil diganti & dikompres');
    } finally {
      setReplaceIndex(null);
      setCompressing(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="block text-sm font-semibold text-slate-700">
          Foto Seragam (Bisa upload lebih dari 1, putar/ganti atau hapus sebelum kirim)
        </label>
        <span className="text-xs text-slate-500">
          {images.length}/{maxFiles} foto
        </span>
      </div>

      <label className="flex flex-col items-center justify-center border-2 border-dashed border-brand-300 bg-brand-50/40 hover:bg-brand-50 rounded-2xl p-5 cursor-pointer transition">
        {compressing ? (
          <Loader2 className="w-7 h-7 text-brand-700 mb-1.5 animate-spin" />
        ) : (
          <Upload className="w-7 h-7 text-brand-700 mb-1.5" />
        )}
        <span className="text-sm font-bold text-brand-800">
          {compressing ? 'Mengompres foto...' : 'Klik untuk pilih foto seragam'}
        </span>
        <span className="text-xs text-slate-500 mt-0.5">Otomatis dikompres agar upload cepat & ringan</span>
        <input type="file" accept="image/*" multiple onChange={handleFilesSelected} disabled={compressing} className="hidden" />
      </label>

      <input ref={replaceInputRef} type="file" accept="image/*" onChange={handleReplaceFileChange} className="hidden" />

      {images.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 pt-1">
          {images.map((img, idx) => (
            <div
              key={img.id}
              className="relative group rounded-xl border border-slate-200 bg-slate-50 overflow-hidden shadow-sm"
            >
              <img src={img.preview} alt={`Preview ${idx + 1}`} className="w-full h-32 object-cover" />
              <div className="p-2 flex items-center justify-between gap-1 bg-white border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => handleRotateImage(idx)}
                  className="flex-1 inline-flex items-center justify-center gap-1 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 rounded-lg transition"
                  title="Putar Foto 90°"
                >
                  <RotateCw className="w-3.5 h-3.5" /> Putar
                </button>
                <button
                  type="button"
                  onClick={() => triggerReplaceImage(idx)}
                  className="flex-1 inline-flex items-center justify-center gap-1 py-1 text-[11px] font-semibold text-brand-700 hover:bg-brand-50 rounded-lg transition"
                  title="Ganti Foto"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Ganti
                </button>
                <button
                  type="button"
                  onClick={() => handleRemoveImage(idx)}
                  className="p-1 text-rose-600 hover:bg-rose-50 rounded-lg transition"
                  title="Hapus Foto"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
