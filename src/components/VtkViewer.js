import React, { useEffect, useRef, useState } from 'react';
import '@kitware/vtk.js/Rendering/Profiles/Geometry';
import axios from 'axios';

import vtkFullScreenRenderWindow from '@kitware/vtk.js/Rendering/Misc/FullScreenRenderWindow';
import vtkActor from '@kitware/vtk.js/Rendering/Core/Actor';
import vtkMapper from '@kitware/vtk.js/Rendering/Core/Mapper';
import vtkSphereSource from '@kitware/vtk.js/Filters/Sources/SphereSource';
import vtkCubeSource from '@kitware/vtk.js/Filters/Sources/CubeSource';
import vtkPlaneSource from '@kitware/vtk.js/Filters/Sources/PlaneSource';
import vtkLight from '@kitware/vtk.js/Rendering/Core/Light';
import vtkPoints from '@kitware/vtk.js/Common/Core/Points';
import vtkPolyData from '@kitware/vtk.js/Common/DataModel/PolyData';

const VtkViewer = ({ geologicalData }) => {
  const vtkContainerRef = useRef(null);
  const [renderWindow, setRenderWindow] = useState(null);
  const [renderer, setRenderer] = useState(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [currentData, setCurrentData] = useState(null);

  useEffect(() => {
    if (!vtkContainerRef.current || isInitialized) return;

    try {
      console.log('Initializing VTK.js...');
      
      // Create the full screen render window
      const fullScreenRenderer = vtkFullScreenRenderWindow.newInstance({
        rootContainer: vtkContainerRef.current,
        containerStyle: {
          height: '600px',
          width: '100%',
          position: 'relative'
        }
      });

      const renderer = fullScreenRenderer.getRenderer();
      const renderWindow = fullScreenRenderer.getRenderWindow();

      // Set background color
      renderer.setBackground(0.1, 0.2, 0.4);

      // Add enhanced lighting
      const light1 = vtkLight.newInstance();
      light1.setPosition(1, 1, 1);
      light1.setIntensity(0.8);
      renderer.addLight(light1);

      const light2 = vtkLight.newInstance();
      light2.setPosition(-1, -1, -1);
      light2.setIntensity(0.5);
      renderer.addLight(light2);

      const light3 = vtkLight.newInstance();
      light3.setPosition(0, 1, 0);
      light3.setIntensity(0.6);
      renderer.addLight(light3);

      // Create test objects
      createTestObjects(renderer);

      // Set camera position for 3D view
      const camera = renderer.getActiveCamera();
      camera.setPosition(100, 100, 100);
      camera.setFocalPoint(0, 0, 0);
      camera.setViewUp(0, 1, 0);
      
      // Reset camera to fit all objects
      renderer.resetCamera();
      
      // Render the scene
      renderWindow.render();

      setRenderWindow(renderWindow);
      setRenderer(renderer);
      setIsInitialized(true);

      console.log('VTK.js initialized successfully!');

    } catch (error) {
      console.error('Error initializing VTK.js:', error);
    }

    // Cleanup function
    return () => {
      if (renderWindow) {
        renderWindow.delete();
      }
    };
  }, [isInitialized]);

  const createTestObjects = (renderer) => {
    // Create a red sphere
    const sphereSource = vtkSphereSource.newInstance({ radius: 20 });
    const sphereMapper = vtkMapper.newInstance();
    sphereMapper.setInputConnection(sphereSource.getOutputPort());
    const sphereActor = vtkActor.newInstance();
    sphereActor.setMapper(sphereMapper);
    sphereActor.getProperty().setColor(1, 0, 0); // Red
    sphereActor.setPosition(30, 0, 0);
    renderer.addActor(sphereActor);

    // Create a green cube
    const cubeSource = vtkCubeSource.newInstance({ xLength: 25, yLength: 25, zLength: 25 });
    const cubeMapper = vtkMapper.newInstance();
    cubeMapper.setInputConnection(cubeSource.getOutputPort());
    const cubeActor = vtkActor.newInstance();
    cubeActor.setMapper(cubeMapper);
    cubeActor.getProperty().setColor(0, 1, 0); // Green
    cubeActor.setPosition(-30, 0, 0);
    renderer.addActor(cubeActor);

    // Create a blue cube
    const blueCubeSource = vtkCubeSource.newInstance({ xLength: 20, yLength: 20, zLength: 20 });
    const blueCubeMapper = vtkMapper.newInstance();
    blueCubeMapper.setInputConnection(blueCubeSource.getOutputPort());
    const blueCubeActor = vtkActor.newInstance();
    blueCubeActor.setMapper(blueCubeMapper);
    blueCubeActor.getProperty().setColor(0, 0, 1); // Blue
    blueCubeActor.setPosition(0, 30, 0);
    renderer.addActor(blueCubeActor);

    // Create a yellow ground plane
    const planeSource = vtkPlaneSource.newInstance({ 
      xResolution: 10, 
      yResolution: 10,
      origin: [-50, -20, -50],
      point1: [50, -20, -50],
      point2: [-50, -20, 50]
    });
    const planeMapper = vtkMapper.newInstance();
    planeMapper.setInputConnection(planeSource.getOutputPort());
    const planeActor = vtkActor.newInstance();
    planeActor.setMapper(planeMapper);
    planeActor.getProperty().setColor(1, 1, 0); // Yellow
    planeActor.getProperty().setOpacity(0.7);
    renderer.addActor(planeActor);

    console.log('Test objects created successfully');
  };

  const createTerrain = () => {
    if (!renderer) return;

    console.log('Creating synthetic terrain...');
    
    // Remove existing actors (optional - for clean terrain view)
    const actors = renderer.getActors();
    actors.forEach(actor => {
      if (actor.getProperty().getColor()[2] !== 0.4) { // Keep background, remove test objects
        renderer.removeActor(actor);
      }
    });

    // Create terrain using a plane with height variations
    const terrainSource = vtkPlaneSource.newInstance({
      xResolution: 50,
      yResolution: 50,
      origin: [-100, 0, -100],
      point1: [100, 0, -100],
      point2: [-100, 0, 100]
    });

    // Get the terrain data and modify heights
    const terrainData = terrainSource.getOutputData();
    const points = terrainData.getPoints();
    const pointsData = points.getData();

    // Add height variations to create terrain
    for (let i = 0; i < pointsData.length; i += 3) {
      const x = pointsData[i];
      const z = pointsData[i + 2];
      // Create hills using sine waves
      const height = 20 * Math.sin(x * 0.05) * Math.cos(z * 0.05) + 
                    10 * Math.sin(x * 0.1) * Math.sin(z * 0.1);
      pointsData[i + 1] = height; // Set Y coordinate (height)
    }

    points.setData(pointsData);
    terrainData.modified();

    const terrainMapper = vtkMapper.newInstance();
    terrainMapper.setInputData(terrainData);
    
    const terrainActor = vtkActor.newInstance();
    terrainActor.setMapper(terrainMapper);
    terrainActor.getProperty().setColor(0.4, 0.8, 0.2); // Green terrain
    
    renderer.addActor(terrainActor);

    // Reset camera for terrain view
    const camera = renderer.getActiveCamera();
    camera.setPosition(150, 100, 150);
    camera.setFocalPoint(0, 0, 0);
    renderer.resetCamera();
    
    renderWindow.render();
    console.log('Terrain created successfully');
  };

  const resetView = () => {
    if (!renderer) return;
    
    // Remove all actors
    const actors = renderer.getActors();
    actors.forEach(actor => renderer.removeActor(actor));
    
    // Recreate test objects
    createTestObjects(renderer);
    
    // Reset camera
    const camera = renderer.getActiveCamera();
    camera.setPosition(100, 100, 100);
    camera.setFocalPoint(0, 0, 0);
    renderer.resetCamera();
    
    renderWindow.render();
  };

  const renderGeologicalData = (geologicalData) => {
    if (!renderer || !geologicalData) return;

    console.log('Rendering geological data:', geologicalData);
    
    // COMPLETELY CLEAR the renderer - remove all actors
    const actors = renderer.getActors();
    console.log(`Removing ${actors.length} existing actors`);
    actors.forEach(actor => {
      renderer.removeActor(actor);
      actor.delete(); // Properly delete VTK objects
    });

    // Clear any volumes as well
    const volumes = renderer.getVolumes();
    volumes.forEach(volume => {
      renderer.removeVolume(volume);
      volume.delete();
    });

    // Calculate appropriate sphere radius based on data scale
    const bounds = geologicalData.boundingBox;
    const rangeX = bounds.maxX - bounds.minX;
    const rangeY = bounds.maxY - bounds.minY;
    const rangeZ = bounds.maxZ - bounds.minZ;
    const maxRange = Math.max(rangeX, rangeY, rangeZ);
    
    // For geographic coordinates (lat/lon), use a much larger sphere radius
    let sphereRadius;
    if (maxRange < 1000) { // Likely geographic coordinates (degrees)
      sphereRadius = maxRange * 0.1; // 10% of range for geographic data
    } else { // Large coordinate systems (UTM, etc.)
      sphereRadius = maxRange * 0.01; // 1% of range for large coordinates
    }
    sphereRadius = Math.max(sphereRadius, 0.001); // Minimum radius

    console.log(`Data bounds: X(${bounds.minX}-${bounds.maxX}), Y(${bounds.minY}-${bounds.maxY}), Z(${bounds.minZ}-${bounds.maxZ})`);
    console.log(`Using sphere radius: ${sphereRadius}`);

    // Create small spheres for each geological point
    geologicalData.points.forEach((point, index) => {
      const sphereSource = vtkSphereSource.newInstance({
        center: [point.x, point.y, point.z],
        radius: sphereRadius,
        phiResolution: 12,
        thetaResolution: 12
      });

      const mapper = vtkMapper.newInstance();
      mapper.setInputConnection(sphereSource.getOutputPort());

      const actor = vtkActor.newInstance();
      actor.setMapper(mapper);
      
      // Set sphere visualization properties - make them more visible
      actor.getProperty().setColor(0.1, 0.9, 0.1); // Bright green color
      actor.getProperty().setOpacity(1.0);
      
      renderer.addActor(actor);
    });

    // If we have elevation data, create a terrain surface
    if (geologicalData.points.length > 10) {
      createTerrainFromPoints(geologicalData.points);
    }

    // Position camera to focus on geological data
    const camera = renderer.getActiveCamera();
    const centerX = (bounds.minX + bounds.maxX) / 2;
    const centerY = (bounds.minY + bounds.maxY) / 2;
    const centerZ = (bounds.minZ + bounds.maxZ) / 2;
    
    // Position camera at a good viewing distance
    let viewDistance;
    if (maxRange < 1000) { // Geographic coordinates
      viewDistance = Math.max(maxRange * 3, 1); // Minimum 1 unit distance
    } else { // Large coordinate systems
      viewDistance = maxRange * 1.5;
    }
    
    camera.setPosition(
      centerX + viewDistance,
      centerY + viewDistance,
      centerZ + viewDistance
    );
    camera.setFocalPoint(centerX, centerY, centerZ);
    camera.setViewUp(0, 0, 1); // Z-up orientation for geological data

    // Force camera reset and render
    renderer.resetCamera();
    renderer.resetCameraClippingRange();
    renderWindow.render();
    
    // Debug: Check what actors are actually in the scene
    const finalActors = renderer.getActors();
    console.log(`Final actor count in scene: ${finalActors.length}`);
    finalActors.forEach((actor, index) => {
      const bounds = actor.getBounds();
      console.log(`Actor ${index} bounds:`, bounds);
    });
    
    // Force multiple renders to ensure visibility
    renderWindow.render();
    setTimeout(() => {
      renderWindow.render();
      console.log('Forced additional render');
    }, 100);
    
    console.log(`Successfully rendered ${geologicalData.points.length} geological points at center (${centerX}, ${centerY}, ${centerZ})`);
    console.log(`Camera positioned at distance ${viewDistance} from center`);
  };

  const createTerrainFromPoints = (points) => {
    // Create a simplified terrain surface from points
    // This is a basic implementation - in production you'd use more sophisticated methods
    
    if (points.length < 4) return;

    // Find grid boundaries
    const minX = Math.min(...points.map(p => p.x));
    const maxX = Math.max(...points.map(p => p.x));
    const minY = Math.min(...points.map(p => p.y));
    const maxY = Math.max(...points.map(p => p.y));

    // Create a plane and modify its points based on elevation data
    const planeSource = vtkPlaneSource.newInstance({
      xResolution: 20,
      yResolution: 20,
      origin: [minX, minY, 0],
      point1: [maxX, minY, 0],
      point2: [minX, maxY, 0]
    });

    const planeData = planeSource.getOutputData();
    const planePoints = planeData.getPoints();
    const planePointsData = planePoints.getData();

    // Interpolate elevation for each plane point
    for (let i = 0; i < planePointsData.length; i += 3) {
      const x = planePointsData[i];
      const y = planePointsData[i + 1];
      
      // Find nearest geological point and use its elevation
      let minDistance = Infinity;
      let nearestZ = 0;
      
      points.forEach(point => {
        const distance = Math.sqrt((x - point.x) ** 2 + (y - point.y) ** 2);
        if (distance < minDistance) {
          minDistance = distance;
          nearestZ = point.z;
        }
      });
      
      planePointsData[i + 2] = nearestZ; // Set Z coordinate
    }

    planePoints.setData(planePointsData);
    planeData.modified();

    const terrainMapper = vtkMapper.newInstance();
    terrainMapper.setInputData(planeData);
    
    const terrainActor = vtkActor.newInstance();
    terrainActor.setMapper(terrainMapper);
    terrainActor.getProperty().setColor(0.6, 0.4, 0.2); // Brown terrain color
    terrainActor.getProperty().setOpacity(0.8);
    
    renderer.addActor(terrainActor);
  };

  // Function to completely clear the scene
  const clearScene = () => {
    if (!renderer) return;
    
    console.log('Clearing entire scene...');
    
    // Remove all actors
    const actors = renderer.getActors();
    actors.forEach(actor => {
      renderer.removeActor(actor);
      actor.delete();
    });
    
    // Remove all volumes
    const volumes = renderer.getVolumes();
    volumes.forEach(volume => {
      renderer.removeVolume(volume);
      volume.delete();
    });
    
    renderWindow.render();
    console.log('Scene cleared successfully');
  };

  // Test function to create a single large obvious sphere
  const createTestSphere = () => {
    if (!renderer) return;
    
    console.log('Creating large test sphere...');
    
    // Clear everything first
    clearScene();
    
    // Create a large, obvious red sphere at origin
    const sphereSource = vtkSphereSource.newInstance({
      center: [0, 0, 0],
      radius: 50,
      phiResolution: 20,
      thetaResolution: 20
    });

    const mapper = vtkMapper.newInstance();
    mapper.setInputConnection(sphereSource.getOutputPort());

    const actor = vtkActor.newInstance();
    actor.setMapper(mapper);
    actor.getProperty().setColor(1, 0, 0); // Bright red
    
    renderer.addActor(actor);
    
    // Position camera to see the sphere
    const camera = renderer.getActiveCamera();
    camera.setPosition(100, 100, 100);
    camera.setFocalPoint(0, 0, 0);
    camera.setViewUp(0, 0, 1);
    
    renderer.resetCamera();
    renderWindow.render();
    
    console.log('Large test sphere created at origin');
  };

  // Force complete VTK scene rebuild for geological data
  const forceGeologicalRender = (geologicalData) => {
    if (!renderer || !geologicalData) return;
    
    console.log('FORCING complete VTK scene rebuild for geological data');
    
    // Step 1: Completely destroy the current scene
    const allActors = renderer.getActors();
    console.log(`Destroying ${allActors.length} existing actors`);
    allActors.forEach(actor => {
      renderer.removeActor(actor);
      if (actor.delete) actor.delete();
    });
    
    const allVolumes = renderer.getVolumes();
    allVolumes.forEach(volume => {
      renderer.removeVolume(volume);
      if (volume.delete) volume.delete();
    });
    
    // Step 2: Force renderer to acknowledge the changes
    renderer.modified();
    renderWindow.render();
    
    // Step 3: Wait a moment, then rebuild with geological data
    setTimeout(() => {
      console.log('Building new geological scene...');
      
      const bounds = geologicalData.boundingBox;
      const rangeX = bounds.maxX - bounds.minX;
      const rangeY = bounds.maxY - bounds.minY;
      const rangeZ = bounds.maxZ - bounds.minZ;
      const maxRange = Math.max(rangeX, rangeY, rangeZ);
      
      // Calculate sphere radius
      let sphereRadius;
      if (maxRange < 1000) {
        sphereRadius = maxRange * 0.1;
      } else {
        sphereRadius = maxRange * 0.01;
      }
      sphereRadius = Math.max(sphereRadius, 0.001);
      
      console.log(`Creating ${geologicalData.points.length} geological spheres with radius ${sphereRadius}`);
      
      // Create geological spheres
      geologicalData.points.forEach((point, index) => {
        const sphereSource = vtkSphereSource.newInstance({
          center: [point.x, point.y, point.z],
          radius: sphereRadius,
          phiResolution: 12,
          thetaResolution: 12
        });

        const mapper = vtkMapper.newInstance();
        mapper.setInputConnection(sphereSource.getOutputPort());

        const actor = vtkActor.newInstance();
        actor.setMapper(mapper);
        actor.getProperty().setColor(0.1, 0.9, 0.1); // Bright green
        actor.getProperty().setOpacity(1.0);
        
        renderer.addActor(actor);
      });
      
      // Position camera
      const centerX = (bounds.minX + bounds.maxX) / 2;
      const centerY = (bounds.minY + bounds.maxY) / 2;
      const centerZ = (bounds.minZ + bounds.maxZ) / 2;
      
      let viewDistance = maxRange < 1000 ? Math.max(maxRange * 3, 1) : maxRange * 1.5;
      
      const camera = renderer.getActiveCamera();
      camera.setPosition(
        centerX + viewDistance,
        centerY + viewDistance,
        centerZ + viewDistance
      );
      camera.setFocalPoint(centerX, centerY, centerZ);
      camera.setViewUp(0, 0, 1);
      
      // Force multiple renders
      renderer.resetCamera();
      renderer.resetCameraClippingRange();
      renderer.modified();
      renderWindow.render();
      
      // Additional forced renders
      setTimeout(() => renderWindow.render(), 50);
      setTimeout(() => renderWindow.render(), 100);
      
      console.log(`GEOLOGICAL SCENE REBUILT: ${geologicalData.points.length} points at center (${centerX}, ${centerY}, ${centerZ})`);
      
      // Verify actors in scene
      const finalActors = renderer.getActors();
      console.log(`Final scene has ${finalActors.length} actors`);
      
    }, 100);
  };

  // NUCLEAR OPTION: Completely reinitialize VTK when geological data loads
  const nuclearReinitialize = (geologicalData) => {
    console.log('🚨 NUCLEAR REINITIALIZE: Completely rebuilding VTK context');
    
    // Step 1: Properly destroy VTK objects and clean up event listeners
    if (renderWindow) {
      try {
        const interactor = renderWindow.getInteractor();
        if (interactor) {
          interactor.unbindEvents();
          interactor.delete();
        }
        renderWindow.delete();
      } catch (error) {
        console.warn('Error cleaning up renderWindow:', error);
      }
    }
    if (renderer) {
      try {
        renderer.delete();
      } catch (error) {
        console.warn('Error cleaning up renderer:', error);
      }
    }
    
    // Step 2: Thoroughly clear the container and reset references
    if (vtkContainerRef.current) {
      vtkContainerRef.current.innerHTML = '';
      // Force DOM cleanup
      vtkContainerRef.current.style.width = '100%';
      vtkContainerRef.current.style.height = '100%';
    }
    
    // Step 3: Reset state variables
    setRenderWindow(null);
    setRenderer(null);
    
    // Step 4: Recreate VTK from scratch with proper error handling
    setTimeout(() => {
      console.log('🔄 Recreating VTK context for geological data...');
      
      // Ensure container is available and properly sized
      if (!vtkContainerRef.current) {
        console.error('❌ VTK container not available for reinitialize');
        return;
      }
      
      try {
        const newRenderWindow = vtkFullScreenRenderWindow.newInstance({
          container: vtkContainerRef.current,
          background: [0.2, 0.3, 0.6]
        });
        
        const newRenderer = newRenderWindow.getRenderer();
        
        // Ensure interactor is properly initialized
        const interactor = newRenderWindow.getInteractor();
        if (interactor) {
          interactor.initialize();
          interactor.bindEvents(vtkContainerRef.current);
        }
        
        console.log('✅ VTK context recreated successfully');
        
        // Create realistic 3D geological terrain from elevation data
        const bounds = geologicalData.boundingBox;
        const rangeX = bounds.maxX - bounds.minX;
        const rangeY = bounds.maxY - bounds.minY;
        const rangeZ = bounds.maxZ - bounds.minZ;
        
        console.log(`🏔️ Creating realistic geological terrain from ${geologicalData.points.length} elevation points`);
      
      // Create a LARGE, OBVIOUS terrain surface that MUST be visible
      console.log(`🏔️ Creating LARGE VISIBLE terrain surface from ${geologicalData.points.length} points`);
      
      // Create a large, obvious cube first to test if ANY geometry shows up
      const cubeSource = vtkCubeSource.newInstance({
        xLength: rangeX,
        yLength: rangeY,
        zLength: rangeZ * 0.1,
        center: [(bounds.minX + bounds.maxX) / 2, (bounds.minY + bounds.maxY) / 2, (bounds.minZ + bounds.maxZ) / 2]
      });
      
      const cubeMapper = vtkMapper.newInstance();
      cubeMapper.setInputConnection(cubeSource.getOutputPort());
      
      const cubeActor = vtkActor.newInstance();
      cubeActor.setMapper(cubeMapper);
      cubeActor.getProperty().setColor(0.8, 0.6, 0.4); // Tan/brown color
      cubeActor.getProperty().setOpacity(0.8);
      cubeActor.getProperty().setRepresentationToSurface();
      
      console.log(`🧊 Adding LARGE TEST CUBE to renderer`);
      newRenderer.addActor(cubeActor);
      
      // Also create a simple plane surface
      const planeSource = vtkPlaneSource.newInstance({
        xResolution: 10,
        yResolution: 10,
        origin: [bounds.minX, bounds.minY, bounds.minZ],
        point1: [bounds.maxX, bounds.minY, bounds.minZ],
        point2: [bounds.minX, bounds.maxY, bounds.maxZ] // Use max Z for visible elevation
      });
      
      const planeMapper = vtkMapper.newInstance();
      planeMapper.setInputConnection(planeSource.getOutputPort());
      
      const planeActor = vtkActor.newInstance();
      planeActor.setMapper(planeMapper);
      planeActor.getProperty().setColor(0.5, 0.7, 0.3); // Green terrain
      planeActor.getProperty().setOpacity(0.9);
      planeActor.getProperty().setRepresentationToSurface();
      
      console.log(`🌍 Adding PLANE SURFACE to renderer`);
      newRenderer.addActor(planeActor);
      
      // Verify terrain actors were added
      const actorsAfterTerrain = newRenderer.getActors();
      console.log(`📊 Actors after adding terrain: ${actorsAfterTerrain.length}`);
      
      // Add visible marker points for data locations
      const maxRange = Math.max(rangeX, rangeY, rangeZ);
      console.log(`📍 Adding ${geologicalData.points.length} marker points`);
      
      geologicalData.points.forEach((point, index) => {
        const sphereSource = vtkSphereSource.newInstance({
          center: [point.x, point.y, point.z + rangeZ * 0.02], // Above terrain
          radius: Math.max(rangeZ * 0.01, 0.001), // Visible markers
          phiResolution: 8,
          thetaResolution: 8
        });

        const mapper = vtkMapper.newInstance();
        mapper.setInputConnection(sphereSource.getOutputPort());

        const actor = vtkActor.newInstance();
        actor.setMapper(mapper);
        actor.getProperty().setColor(1.0, 0.2, 0.2); // Bright red markers
        actor.getProperty().setOpacity(1.0);
        
        newRenderer.addActor(actor);
      });
      
      console.log(`✅ Added all ${geologicalData.points.length} marker points`);
      
      // Setup lighting
      const light1 = vtkLight.newInstance();
      light1.setPosition(1, 1, 1);
      light1.setIntensity(0.8);
      newRenderer.addLight(light1);
      
      const light2 = vtkLight.newInstance();
      light2.setPosition(-1, -1, 1);
      light2.setIntensity(0.6);
      newRenderer.addLight(light2);
      
      // Position camera
      const centerX = (bounds.minX + bounds.maxX) / 2;
      const centerY = (bounds.minY + bounds.maxY) / 2;
      const centerZ = (bounds.minZ + bounds.maxZ) / 2;
      
      let viewDistance = maxRange < 1000 ? Math.max(maxRange * 3, 1) : maxRange * 1.5;
      
      const camera = newRenderer.getActiveCamera();
      camera.setPosition(
        centerX + viewDistance,
        centerY + viewDistance,
        centerZ + viewDistance
      );
      camera.setFocalPoint(centerX, centerY, centerZ);
      camera.setViewUp(0, 0, 1);
      
      newRenderer.resetCamera();
      newRenderer.resetCameraClippingRange();
      newRenderWindow.getRenderWindow().render();
      
        // Update refs
        setRenderWindow(newRenderWindow);
        setRenderer(newRenderer);
        
        console.log(`✅ NUCLEAR REINITIALIZE COMPLETE: ${geologicalData.points.length} geological points displayed`);
        console.log(`📍 Camera focused on (${centerX}, ${centerY}, ${centerZ})`);
        
        // Verify final state
        const finalActors = newRenderer.getActors();
        console.log(`🎯 Final verification: ${finalActors.length} actors in fresh scene`);
        
      } catch (error) {
        console.error('❌ Error during VTK reinitialize:', error);
        // Fallback: try to create a basic VTK context
        try {
          const fallbackRenderWindow = vtkFullScreenRenderWindow.newInstance({
            container: vtkContainerRef.current,
            background: [0.2, 0.3, 0.6]
          });
          setRenderWindow(fallbackRenderWindow);
          setRenderer(fallbackRenderWindow.getRenderer());
          console.log('🔄 Fallback VTK context created');
        } catch (fallbackError) {
          console.error('❌ Fallback VTK creation also failed:', fallbackError);
        }
      }
      
    }, 200);
  };

  // Effect to handle geological data changes
  useEffect(() => {
    console.log('VtkViewer: geologicalData changed:', geologicalData);
    console.log('VtkViewer: renderer available:', !!renderer);
    
    if (geologicalData && vtkContainerRef.current) {
      console.log('VtkViewer: 🚨 TRIGGERING NUCLEAR REINITIALIZE');
      nuclearReinitialize(geologicalData);
      setCurrentData(geologicalData);
    } else if (!geologicalData && renderer) {
      console.log('VtkViewer: No geological data, showing test objects');
      // Keep showing test objects when no geological data
    }
  }, [geologicalData]);

  return (
    <div style={{ width: '100%', height: '100vh', position: 'relative' }}>
      <div style={{ 
        position: 'absolute', 
        top: '10px', 
        left: '10px', 
        zIndex: 1000,
        display: 'flex',
        gap: '10px'
      }}>
        <button 
          onClick={createTerrain}
          style={{
            padding: '10px 20px',
            backgroundColor: '#4CAF50',
            color: 'white',
            border: 'none',
            borderRadius: '5px',
            cursor: 'pointer'
          }}
        >
          Create 3D Terrain
        </button>
        <button 
          onClick={clearScene}
          style={{
            padding: '10px 20px',
            backgroundColor: '#FF9800',
            color: 'white',
            border: 'none',
            borderRadius: '5px',
            cursor: 'pointer'
          }}
        >
          Clear Scene
        </button>
        <button 
          onClick={resetView}
          style={{
            padding: '10px 20px',
            backgroundColor: '#2196F3',
            color: 'white',
            border: 'none',
            borderRadius: '5px',
            cursor: 'pointer'
          }}
        >
          Reset to Test Objects
        </button>
      </div>
      
      <div 
        ref={vtkContainerRef}
        style={{ 
          width: '100%', 
          height: '100%',
          position: 'relative'
        }}
      />
      
      {!isInitialized && (
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          fontSize: '18px',
          color: '#333'
        }}>
          Initializing VTK.js...
        </div>
      )}
    </div>
  );
};

export default VtkViewer;
