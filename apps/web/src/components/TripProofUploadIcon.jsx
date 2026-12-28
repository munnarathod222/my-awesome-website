import React, { useRef, useState, useEffect } from 'react';
import { Camera, CheckCircle2, Eye, Trash2, UploadCloud, FileCheck2, ExternalLink, Download, Loader2, X } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import pb from '@/lib/pocketbaseClient.js';
import { toast } from 'sonner';
import { compressDocumentImage } from '@/lib/imageCompressor.js';

export function getTripFileUrl(record, filename) {
  if (!record || !filename) return '';
  try {
    return pb.files.getURL(record, filename);
  } catch {
    return pb.files.getUrl?.(record, filename) || '';
  }
}

export function TripProofUploadIcon({
  label = 'Payment Screenshot',
  existingRecord = null,
  existingFilename = '',
  pendingFile = null,
  onSelectFile,
  onRemove,
}) {
  const inputRef = useRef(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [objectUrl, setObjectUrl] = useState('');

  useEffect(() => {
    if (pendingFile) {
      const url = URL.createObjectURL(pendingFile);
      setObjectUrl(url);
      return () => URL.revokeObjectURL(url);
    }
    setObjectUrl('');
  }, [pendingFile]);

  const savedUrl = existingFilename && existingRecord ? getTripFileUrl(existingRecord, existingFilename) : '';
  const activeUrl = objectUrl || savedUrl;
  const hasFile = Boolean(pendingFile || existingFilename);
  const isPdf = pendingFile
    ? pendingFile.type === 'application/pdf' || /\.pdf$/i.test(pendingFile.name)
    : /\.pdf$/i.test(existingFilename || '');

  const handleFileChange = async (e) => {
    const raw = e.target.files?.[0];
    e.target.value = '';
    if (!raw) return;
    try {
      const processed = raw.type.startsWith('image/') ? await compressDocumentImage(raw) : raw;
      onSelectFile?.(processed || raw);
    } catch {
      onSelectFile?.(raw);
    }
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/*,.pdf"
        className="hidden"
        onChange={handleFileChange}
      />
      <button
        type="button"
        title={hasFile ? `View ${label}` : `Upload ${label}`}
        onClick={() => (hasFile ? setPreviewOpen(true) : inputRef.current?.click())}
        className={`h-9 w-9 shrink-0 rounded-md border flex items-center justify-center transition-colors ${
          hasFile
            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/25'
            : 'bg-background border-border text-muted-foreground hover:text-foreground hover:border-primary/50'
        }`}
      >
        {hasFile ? <CheckCircle2 className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
      </button>

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-lg rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-base">{label}</DialogTitle>
          </DialogHeader>
          <div className="rounded-xl border border-border overflow-hidden bg-muted/30 flex items-center justify-center min-h-[220px] max-h-[60vh]">
            {isPdf ? (
              <iframe src={activeUrl} title={label} className="w-full h-[55vh]" />
            ) : activeUrl ? (
              <img src={activeUrl} alt={label} className="max-w-full max-h-[55vh] object-contain" />
            ) : (
              <div className="text-xs text-muted-foreground">Preview unavailable</div>
            )}
          </div>
          <DialogFooter className="flex flex-wrap gap-2 justify-between sm:justify-between">
            <div className="flex gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()}>
                <UploadCloud className="w-3.5 h-3.5 mr-1" /> Replace
              </Button>
              {onRemove && (
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    onRemove();
                    setPreviewOpen(false);
                  }}
                >
                  <Trash2 className="w-3.5 h-3.5 mr-1" /> Remove
                </Button>
              )}
            </div>
            {activeUrl && (
              <Button type="button" size="sm" onClick={() => window.open(activeUrl, '_blank')}>
                <ExternalLink className="w-3.5 h-3.5 mr-1" /> Open Full
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function TripPodUploadCard({
  existingRecord = null,
  existingFilename = '',
  pendingFile = null,
  onSelectFile,
  onRemove,
}) {
  const inputRef = useRef(null);
  const [objectUrl, setObjectUrl] = useState('');

  useEffect(() => {
    if (pendingFile) {
      const url = URL.createObjectURL(pendingFile);
      setObjectUrl(url);
      return () => URL.revokeObjectURL(url);
    }
    setObjectUrl('');
  }, [pendingFile]);

  const savedUrl = existingFilename && existingRecord ? getTripFileUrl(existingRecord, existingFilename) : '';
  const activeUrl = objectUrl || savedUrl;
  const hasFile = Boolean(pendingFile || existingFilename);
  const isPdf = pendingFile
    ? pendingFile.type === 'application/pdf' || /\.pdf$/i.test(pendingFile.name)
    : /\.pdf$/i.test(existingFilename || '');

  const handleFileChange = async (e) => {
    const raw = e.target.files?.[0];
    e.target.value = '';
    if (!raw) return;
    try {
      const processed = raw.type.startsWith('image/') ? await compressDocumentImage(raw) : raw;
      onSelectFile?.(processed || raw);
    } catch {
      onSelectFile?.(raw);
    }
  };

  return (
    <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/5 space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-sm font-bold flex items-center gap-2 text-emerald-400">
            <FileCheck2 className="w-4 h-4" /> Proof of Delivery (POD)
          </h4>
          <p className="text-[11px] text-muted-foreground">Upload signed POD copy (image or PDF, auto-compressed).</p>
        </div>
        {hasFile && (
          <div className="flex gap-1.5">
            {activeUrl && (
              <Button type="button" size="sm" variant="outline" className="h-7 text-xs" onClick={() => window.open(activeUrl, '_blank')}>
                <Eye className="w-3.5 h-3.5 mr-1" /> View
              </Button>
            )}
            <Button type="button" size="sm" variant="outline" className="h-7 text-xs" onClick={() => inputRef.current?.click()}>
              Replace
            </Button>
            {onRemove && (
              <Button type="button" size="icon" variant="ghost" className="h-7 w-7 text-rose-400" onClick={onRemove}>
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            )}
          </div>
        )}
      </div>

      <input ref={inputRef} type="file" accept="image/*,.pdf" className="hidden" onChange={handleFileChange} />

      {hasFile ? (
        <div className="rounded-lg border border-border overflow-hidden bg-background/60 flex items-center gap-3 p-2">
          {!isPdf && activeUrl ? (
            <img src={activeUrl} alt="POD Preview" className="h-16 w-16 object-cover rounded-md border" />
          ) : (
            <div className="h-16 w-16 rounded-md border flex items-center justify-center bg-muted text-xs font-bold">PDF</div>
          )}
          <div className="text-xs min-w-0">
            <div className="font-semibold truncate">{pendingFile ? pendingFile.name : existingFilename}</div>
            <div className="text-[11px] text-emerald-400">{pendingFile ? 'Ready to save' : 'Uploaded'}</div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="w-full py-5 border border-dashed border-emerald-500/40 rounded-xl hover:bg-emerald-500/10 transition-colors flex flex-col items-center justify-center gap-1 text-xs text-muted-foreground"
        >
          <UploadCloud className="w-5 h-5 text-emerald-400" />
          <span>Click to upload POD (Image or PDF)</span>
        </button>
      )}
    </div>
  );
}

export function TripPodQuickModal({ trip, isOpen, onClose, onUpdated }) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);

  if (!trip) return null;

  const existingFilename = trip.pod_file || '';
  const podUrl = existingFilename ? getTripFileUrl(trip, existingFilename) : '';
  const isPdf = /\.pdf$/i.test(existingFilename);

  const handleUpload = async (e) => {
    const raw = e.target.files?.[0];
    e.target.value = '';
    if (!raw) return;
    setUploading(true);
    try {
      const processed = raw.type.startsWith('image/') ? await compressDocumentImage(raw) : raw;
      const fd = new FormData();
      fd.append('pod_file', processed || raw);
      await pb.collection('trip_logs').update(trip.id, fd, { $autoCancel: false });
      toast.success(`POD uploaded for ${trip.trip_id || trip.id}`);
      onUpdated?.();
      onClose?.();
    } catch (err) {
      toast.error(err?.message || 'Failed to upload POD');
    } finally {
      setUploading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(o) => !o && onClose?.()}>
      <DialogContent className="max-w-2xl rounded-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <FileCheck2 className="w-5 h-5 text-emerald-400" />
            POD — {trip.trip_id || trip.id} {trip.truck_number ? `[${trip.truck_number}]` : ''}
          </DialogTitle>
        </DialogHeader>

        <input ref={inputRef} type="file" accept="image/*,.pdf" className="hidden" onChange={handleUpload} />

        {existingFilename && podUrl ? (
          <div className="space-y-3">
            <div className="rounded-xl border border-border overflow-hidden bg-muted/30 flex items-center justify-center min-h-[260px] max-h-[65vh]">
              {isPdf ? (
                <iframe src={podUrl} title="POD Viewer" className="w-full h-[60vh]" />
              ) : (
                <img src={podUrl} alt="POD" className="max-w-full max-h-[60vh] object-contain" />
              )}
            </div>
            <DialogFooter className="flex flex-wrap gap-2 justify-between sm:justify-between">
              <Button type="button" variant="outline" size="sm" disabled={uploading} onClick={() => inputRef.current?.click()}>
                {uploading ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : <UploadCloud className="w-3.5 h-3.5 mr-1" />}
                Replace POD
              </Button>
              <div className="flex gap-2">
                <a href={podUrl} download={existingFilename} target="_blank" rel="noreferrer">
                  <Button type="button" variant="outline" size="sm">
                    <Download className="w-3.5 h-3.5 mr-1" /> Download
                  </Button>
                </a>
                <Button type="button" size="sm" onClick={() => window.open(podUrl, '_blank')}>
                  <ExternalLink className="w-3.5 h-3.5 mr-1" /> Open Full
                </Button>
              </div>
            </DialogFooter>
          </div>
        ) : (
          <div className="space-y-4">
            <button
              type="button"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
              className="w-full py-12 border-2 border-dashed border-emerald-500/40 rounded-2xl hover:bg-emerald-500/10 transition-colors flex flex-col items-center justify-center gap-2 text-sm text-muted-foreground"
            >
              {uploading ? (
                <>
                  <Loader2 className="w-8 h-8 text-emerald-400 animate-spin" />
                  <span>Uploading POD...</span>
                </>
              ) : (
                <>
                  <UploadCloud className="w-8 h-8 text-emerald-400" />
                  <span className="font-semibold text-foreground">Click to upload Proof of Delivery (POD)</span>
                  <span className="text-xs">Supports images (JPG, PNG, WebP) and PDFs</span>
                </>
              )}
            </button>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={onClose}>
                <X className="w-4 h-4 mr-1" /> Close
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
