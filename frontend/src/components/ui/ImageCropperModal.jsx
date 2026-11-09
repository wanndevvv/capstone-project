import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Modal } from './Modal';
import { Button } from './Button';
import { ZoomIn, ZoomOut, RotateCw, Crop, RefreshCw } from 'lucide-react';

/**
 * Komponen Modal Image Cropper berbasis HTML5 Canvas murni.
 * Memungkinkan pengguna menggeser (pan), memperbesar (zoom), dan memutar gambar
 * agar foto produk makanan beku presisi dan rapi sesuai rasio kartu (4:3).
 *
 * @param {boolean} isOpen - Status terbuka modal.
 * @param {string} imageSrc - Sumber data URL gambar yang dipilih pengguna.
 * @param {number} [aspectRatio=4/3] - Rasio aspek bidang pemotongan.
 * @param {Function} onCrop - Callback menerima data URL JPEG hasil potongan.
 * @param {Function} onClose - Callback saat modal ditutup tanpa menyimpan.
 */
export function ImageCropperModal({
  isOpen,
  imageSrc,
  aspectRatio = 4 / 3,
  onCrop,
  onClose,
}) {
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0); // 0, 90, 180, 270 derajat
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [loadedImage, setLoadedImage] = useState(null);

  const containerRef = useRef(null);
  const canvasRef = useRef(null);

  // Memuat gambar ke objek Image HTML saat imageSrc berubah
  useEffect(() => {
    if (!imageSrc) return;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      setLoadedImage(img);
      setZoom(1);
      setRotation(0);
      setPan({ x: 0, y: 0 });
    };
    img.src = imageSrc;
  }, [imageSrc]);

  // Handler menggambar preview interaktif di canvas
  const drawPreview = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !loadedImage) return;

    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;

    ctx.clearRect(0, 0, width, height);

    ctx.save();
    // Geser titik pusat ke tengah canvas
    ctx.translate(width / 2 + pan.x, height / 2 + pan.y);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(zoom, zoom);

    // Hitung ukuran gambar proporsional agar mengisi canvas
    const imgAspect = loadedImage.width / loadedImage.height;
    const canvasAspect = width / height;

    let drawWidth, drawHeight;
    if (imgAspect > canvasAspect) {
      drawHeight = height;
      drawWidth = height * imgAspect;
    } else {
      drawWidth = width;
      drawHeight = width / imgAspect;
    }

    ctx.drawImage(
      loadedImage,
      -drawWidth / 2,
      -drawHeight / 2,
      drawWidth,
      drawHeight
    );
    ctx.restore();
  }, [loadedImage, pan, zoom, rotation]);

  useEffect(() => {
    drawPreview();
  }, [drawPreview]);

  // Handler interaksi mouse drag (Pan)
  const handleMouseDown = (e) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handleMouseMove = (e) => {
    if (!isDragging) return;
    setPan({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Handler interaksi layar sentuh (Touch pan)
  const handleTouchStart = (e) => {
    if (e.touches.length === 1) {
      setIsDragging(true);
      const touch = e.touches[0];
      setDragStart({ x: touch.clientX - pan.x, y: touch.clientY - pan.y });
    }
  };

  const handleTouchMove = (e) => {
    if (!isDragging || e.touches.length !== 1) return;
    const touch = e.touches[0];
    setPan({
      x: touch.clientX - dragStart.x,
      y: touch.clientY - dragStart.y,
    });
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
  };

  // Putar gambar 90 derajat searah jarum jam
  const handleRotate = () => {
    setRotation((prev) => (prev + 90) % 360);
  };

  // Reset zoom dan posisi ke semula
  const handleReset = () => {
    setZoom(1);
    setRotation(0);
    setPan({ x: 0, y: 0 });
  };

  // Eksekusi potong gambar dan konversi ke data URL JPEG resolusi tinggi
  const handleConfirmCrop = () => {
    const canvas = canvasRef.current;
    if (!canvas || !loadedImage) return;

    // Buat canvas offscreen beresolusi 600x450 untuk hasil tajam
    const targetWidth = 600;
    const targetHeight = Math.round(targetWidth / aspectRatio);

    const offscreenCanvas = document.createElement('canvas');
    offscreenCanvas.width = targetWidth;
    offscreenCanvas.height = targetHeight;
    const offCtx = offscreenCanvas.getContext('2d');

    const scaleRatio = targetWidth / canvas.width;

    offCtx.save();
    offCtx.translate(
      (targetWidth / 2) + (pan.x * scaleRatio),
      (targetHeight / 2) + (pan.y * scaleRatio)
    );
    offCtx.rotate((rotation * Math.PI) / 180);
    offCtx.scale(zoom * scaleRatio, zoom * scaleRatio);

    const imgAspect = loadedImage.width / loadedImage.height;
    const canvasAspect = canvas.width / canvas.height;

    let drawWidth, drawHeight;
    if (imgAspect > canvasAspect) {
      drawHeight = canvas.height;
      drawWidth = canvas.height * imgAspect;
    } else {
      drawWidth = canvas.width;
      drawHeight = canvas.width / imgAspect;
    }

    offCtx.drawImage(
      loadedImage,
      -drawWidth / 2,
      -drawHeight / 2,
      drawWidth,
      drawHeight
    );
    offCtx.restore();

    // Ekspor ke format image/webp berukuran ringan (menghemat ruang simpan hingga 70-80%)
    let croppedDataUrl = offscreenCanvas.toDataURL('image/webp', 0.82);
    if (!croppedDataUrl.startsWith('data:image/webp')) {
      croppedDataUrl = offscreenCanvas.toDataURL('image/jpeg', 0.85);
    }
    onCrop(croppedDataUrl);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Atur & Potong Foto Produk"
    >
      <div className="space-y-4 text-slate-800">
        <p className="text-xs text-slate-500">
          Geser foto untuk menyesuaikan posisi di dalam bingkai, dan gunakan slider untuk memperbesar agar gambar produk terlihat jelas dan menarik.
        </p>

        {/* Area Viewport Pemotongan */}
        <div
          ref={containerRef}
          className="relative w-full aspect-4/3 max-h-[340px] bg-slate-900 rounded-2xl overflow-hidden cursor-grab active:cursor-grabbing border-2 border-dashed border-blue-500 dark:border-blue-400 select-none shadow-inner flex items-center justify-center"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          <canvas
            ref={canvasRef}
            width={400}
            height={300}
            className="w-full h-full object-contain pointer-events-none"
          />

          {/* Garis Bantu Komposisi (Rule of Thirds Overlay) */}
          <div className="absolute inset-0 pointer-events-none grid grid-cols-3 grid-rows-3 border border-white/20">
            <div className="border-r border-b border-white/20" />
            <div className="border-r border-b border-white/20" />
            <div className="border-b border-white/20" />
            <div className="border-r border-b border-white/20" />
            <div className="border-r border-b border-white/20" />
            <div className="border-b border-white/20" />
            <div className="border-r border-white/20" />
            <div className="border-r border-white/20" />
            <div />
          </div>

          <div className="absolute bottom-2 left-2 px-2.5 py-1 bg-black/60 backdrop-blur-md rounded-lg text-[10px] text-white font-medium pointer-events-none">
            Rasio Kartu 4:3
          </div>
        </div>

        {/* Kontrol Zoom & Rotasi */}
        <div className="bg-slate-50 dark:bg-slate-800/80 rounded-2xl p-3 border border-slate-200/80 dark:border-slate-700 space-y-3">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
            <span className="flex items-center gap-1.5">
              <ZoomIn className="w-3.5 h-3.5 text-blue-600" />
              Perbesar Gambar (Zoom: {Math.round(zoom * 100)}%)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRotate}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-slate-700 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-600 transition-colors shadow-2xs"
                title="Putar 90 derajat"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>Putar</span>
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-slate-700 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-600 transition-colors shadow-2xs"
                title="Reset posisi dan zoom"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(1, z - 0.2))}
              className="w-7 h-7 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 flex items-center justify-center text-slate-600 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-600 shrink-0"
              title="Perkecil zoom"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <input
              type="range"
              min="1"
              max="3"
              step="0.05"
              value={zoom}
              onChange={(e) => setZoom(parseFloat(e.target.value))}
              className="flex-1 accent-blue-600 cursor-pointer h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg"
            />
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(3, z + 0.2))}
              className="w-7 h-7 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 flex items-center justify-center text-slate-600 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-600 shrink-0"
              title="Perbesar zoom"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Tombol Aksi */}
        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="rounded-xl"
          >
            Batal
          </Button>
          <Button
            type="button"
            onClick={handleConfirmCrop}
            icon={<Crop className="w-4 h-4" />}
            className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold shadow-xs"
          >
            Terapkan & Simpan Foto
          </Button>
        </div>
      </div>
    </Modal>
  );
}
