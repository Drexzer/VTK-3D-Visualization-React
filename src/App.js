import React, { useState } from 'react';
import './App.css';
import VtkViewer from './components/VtkViewer';
import FileUpload from './components/FileUpload';

function App() {
  const [geologicalData, setGeologicalData] = useState(null);
  const [showUpload, setShowUpload] = useState(true);

  const handleFileUploaded = (uploadedFile) => {
    console.log('File uploaded successfully:', uploadedFile);
    console.log('Uploaded file structure:', JSON.stringify(uploadedFile, null, 2));
    
    if (uploadedFile.data) {
      console.log('Setting geological data:', uploadedFile.data);
      console.log('Geological data points:', uploadedFile.data.points?.length || 0);
      setGeologicalData(uploadedFile.data);
      setShowUpload(false); // Hide upload after successful upload
    } else {
      console.error('No geological data found in upload response');
    }
  };

  const toggleUpload = () => {
    setShowUpload(!showUpload);
  };

  const resetVisualization = () => {
    setGeologicalData(null);
    setShowUpload(true);
  };

  return (
    <div className="App">
      <header style={{ 
        backgroundColor: '#282c34', 
        padding: '20px', 
        color: 'white',
        textAlign: 'center'
      }}>
        <h1>Geological 3D Visualization with VTK.js</h1>
        <p>Upload geological files (.csv, .shp, .kml, .kmz, .dxf, .dwg, .tif, .tiff, .stl, .geojson, .json, .geojsonl) for 3D visualization</p>
        <div style={{ marginTop: '10px' }}>
          <button 
            onClick={toggleUpload}
            style={{
              padding: '8px 16px',
              backgroundColor: '#4CAF50',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              marginRight: '10px'
            }}
          >
            {showUpload ? 'Hide Upload' : 'Show Upload'}
          </button>
          <button 
            onClick={resetVisualization}
            style={{
              padding: '8px 16px',
              backgroundColor: '#f44336',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer'
            }}
          >
            Reset Visualization
          </button>
        </div>
      </header>
      
      {showUpload && (
        <FileUpload onFileUploaded={handleFileUploaded} />
      )}
      
      <main style={{ height: showUpload ? 'calc(100vh - 300px)' : 'calc(100vh - 120px)' }}>
        <VtkViewer geologicalData={geologicalData} />
      </main>
      
      {geologicalData && (
        <div style={{
          position: 'absolute',
          bottom: '10px',
          left: '10px',
          backgroundColor: 'rgba(0,0,0,0.7)',
          color: 'white',
          padding: '10px',
          borderRadius: '5px',
          fontSize: '12px'
        }}>
          <strong>Geological Data Info:</strong><br/>
          Points: {geologicalData.points?.length || 0}<br/>
          Features: {geologicalData.features?.length || 0}<br/>
          File Type: {geologicalData.properties?.type || 'Unknown'}
        </div>
      )}
    </div>
  );
}

export default App;
