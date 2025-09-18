import React, { useState } from 'react';
import axios from 'axios';

const FileUpload = ({ onFileUploaded }) => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');
  const [supportedFormats, setSupportedFormats] = useState([]);

  React.useEffect(() => {
    // Fetch supported formats from backend
    fetchSupportedFormats();
  }, []);

  const fetchSupportedFormats = async () => {
    try {
      const response = await axios.get('http://localhost:8085/api/geological/supported-formats');
      setSupportedFormats(response.data.formats);
    } catch (error) {
      console.error('Error fetching supported formats:', error);
    }
  };

  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (file) {
      const extension = file.name.split('.').pop().toLowerCase();
      if (supportedFormats.includes(extension)) {
        setSelectedFile(file);
        setUploadStatus('');
      } else {
        setUploadStatus(`Unsupported file format. Supported formats: ${supportedFormats.join(', ')}`);
        setSelectedFile(null);
      }
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setUploadStatus('Please select a file first');
      return;
    }

    setUploading(true);
    setUploadStatus('Uploading file...');

    const formData = new FormData();
    formData.append('file', selectedFile);

    try {
      const response = await axios.post('http://localhost:8085/api/geological/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      setUploadStatus('File uploaded successfully!');
      console.log('Upload response:', response.data);
      console.log('Geological data from response:', response.data.data);
      
      // Notify parent component about successful upload
      if (onFileUploaded) {
        onFileUploaded(response.data);
      }
    } catch (error) {
      console.error('Upload error:', error);
      setUploadStatus(`Upload failed: ${error.response?.data?.message || error.message}`);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div style={{
      padding: '20px',
      border: '2px dashed #ccc',
      borderRadius: '10px',
      margin: '20px',
      backgroundColor: '#f9f9f9'
    }}>
      <h3>Upload Geological File</h3>
      <p>Supported formats: {supportedFormats.join(', ')}</p>
      
      <input
        type="file"
        onChange={handleFileSelect}
        accept={supportedFormats.map(format => `.${format}`).join(',')}
        style={{ margin: '10px 0' }}
      />
      
      {selectedFile && (
        <div style={{ margin: '10px 0' }}>
          <strong>Selected file:</strong> {selectedFile.name} ({(selectedFile.size / 1024).toFixed(2)} KB)
        </div>
      )}
      
      <button
        onClick={handleUpload}
        disabled={!selectedFile || uploading}
        style={{
          padding: '10px 20px',
          backgroundColor: uploading ? '#ccc' : '#4CAF50',
          color: 'white',
          border: 'none',
          borderRadius: '5px',
          cursor: uploading ? 'not-allowed' : 'pointer',
          margin: '10px 0'
        }}
      >
        {uploading ? 'Uploading...' : 'Upload File'}
      </button>
      
      {uploadStatus && (
        <div style={{
          margin: '10px 0',
          padding: '10px',
          backgroundColor: uploadStatus.includes('failed') || uploadStatus.includes('Unsupported') ? '#ffebee' : '#e8f5e8',
          color: uploadStatus.includes('failed') || uploadStatus.includes('Unsupported') ? '#c62828' : '#2e7d32',
          borderRadius: '5px'
        }}>
          {uploadStatus}
        </div>
      )}
    </div>
  );
};

export default FileUpload;
