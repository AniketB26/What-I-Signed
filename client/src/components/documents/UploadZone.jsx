import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, FileText, X } from 'lucide-react';
import { useUploadDocument } from '../../hooks/useDocuments';
import { MAX_FILE_SIZE, MAX_FILE_SIZE_MB } from '../../utils/fileHelpers';
import { formatFileSize } from '../../utils/formatDate';
import Button from '../ui/Button';

export default function UploadZone() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const uploadMutation = useUploadDocument();
  const isUploading = uploadMutation.isPending;

  const onDrop = useCallback((acceptedFiles) => {
    if (acceptedFiles.length > 0) {
      setSelectedFile(acceptedFiles[0]);
      setUploadProgress(0);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive, isDragReject, fileRejections } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'image/jpeg': ['.jpeg', '.jpg'],
      'image/png': ['.png'],
      'image/webp': ['.webp'],
    },
    multiple: false,
    maxSize: MAX_FILE_SIZE,
    disabled: isUploading,
  });

  const removeFile = () => {
    setSelectedFile(null);
    setUploadProgress(0);
  };

  const handleUpload = () => {
    if (!selectedFile || isUploading) return;
    setUploadProgress(0);
    uploadMutation.mutate({ file: selectedFile, onProgress: setUploadProgress }, { onSuccess: removeFile });
  };

  return (
    <section aria-labelledby="filing-desk-heading" className="space-y-3">
      <div
        {...getRootProps({ role: 'button', 'aria-label': 'Browse for a document', 'aria-disabled': isUploading })}
        className={`grain cursor-pointer border-2 border-dashed px-4 py-8 text-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt-600
          ${isDragReject ? 'border-press-700 bg-press-50' : isDragActive ? 'border-cobalt-700 bg-cobalt-50' : 'border-ink-900 bg-paper-200 hover:bg-paper-300'}`}
      >
        <input {...getInputProps({ id: 'upload-document', name: 'document' })} />
        <Upload size={26} className="mx-auto mb-3 text-press-700" aria-hidden="true" />
        <p className="editorial-kicker text-press-700">Filing Desk</p>
        <h2 id="filing-desk-heading" className="mt-1 font-display text-2xl font-black">Submit Document</h2>
        <p className="mt-2 font-serif text-lg">{isDragActive ? 'Drop your document here' : <>Drag a file here or <span className="underline underline-offset-2">browse files</span>.</>}</p>
        <p className="mt-2 font-mono text-[10px] uppercase tracking-wider text-ink-700">PDF, DOCX, JPEG, PNG, WebP · Max {MAX_FILE_SIZE_MB} MB</p>
      </div>
      {fileRejections.length > 0 && (
        <p role="alert" className="border border-press-700 bg-press-50 p-3 text-sm text-press-700">Choose one supported file no larger than {MAX_FILE_SIZE_MB} MB.</p>
      )}
      {selectedFile && (
        <div className="broadsheet-card space-y-3 p-4">
          <div className="flex flex-wrap items-center gap-3">
            <FileText size={20} className="shrink-0 text-cobalt-700" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="break-words text-sm font-semibold">{selectedFile.name}</p>
              <p className="font-mono text-xs text-ink-600">{formatFileSize(selectedFile.size)}</p>
            </div>
            {!isUploading && (
              <Button type="button" variant="ghost" size="sm" icon={X} aria-label="Remove file" onClick={removeFile} />
            )}
            <Button type="button" variant="press" size="sm" icon={Upload} loading={isUploading} onClick={handleUpload}>Upload &amp; Analyze</Button>
          </div>
          {isUploading && (
            <div role="progressbar" aria-label="Uploading document" aria-valuenow={uploadProgress} className="h-2 border border-ink-900 bg-paper-200">
              <div className="h-full bg-press-600 transition-[width]" style={{ width: `${uploadProgress}%` }} />
            </div>
          )}
        </div>
      )}
    </section>
  );
}
