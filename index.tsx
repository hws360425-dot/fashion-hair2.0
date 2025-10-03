import React, { useState, useRef, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleGenAI, Modality } from "@google/genai";

const FASHION_STYLES = [
  "Classic / Casual", "Street wear", "Vintage", "Goth", "Preppy", "Minimalist",
  "Athleisure", "Old Money / Quiet Luxury", "Bohemian (Boho)",
  "Business Casual", "90s Grunge", "Cocktail / Formal", "Other..."
];

const MOOD_STYLES = [
  "Candid photo (자연스러운 스냅 사진)", "Taken on a smartphone (스마트폰으로 찍은 듯한)",
  "POV (Point of View) (1인칭 시점)", "Mirror selfie (거울 셀카)", "Film grain (필름 그레인)",
  "Analog film photography (아날로그 필름 사진)", "Light leaks (빛샘 현상)",
  "Golden hour (골든아워)", "Sun-drenched room (햇살 가득한 방)",
  "Desaturated colors (채도가 낮은 색감)", "Shot on a 35mm lens (35mm 렌즈로 촬영)",
  "Shallow depth of field (얕은 심도)"
];

const HAIRSTYLES = [
  "bang short bob", "shaggy cut", "chin-length blunt bob", "medium-length", "c-curl layered hair", 
  "wavy bob without bangs", "long straight hair with bangs", "long wavy hair", 
  "long straight one-length cut", "boyish cut"
];

const THEMES = {
  style: {
    id: 'style',
    title: 'Style Lookbook',
    description: 'Your personal fashion photoshoot.',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 2l6 6-4 4-6-6-4-4Z"/><path d="m2 22 1.4-1.4"/><path d="M20 8 12 16"/><path d="m11 11 1.4 1.4"/><path d="M14 4 12 6"/><path d="m6 12 2-2"/><path d="M18 12h2"/><path d="M12 18v2"/><path d="M7.5 7.5 10 10"/>
      </svg>
    ),
  },
  hair: {
    id: 'hair',
    title: 'Hair Styler',
    description: 'Try on new hairstyles and colors.',
    icon: (
       <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M13 14.5s2 2.5 5 2.5c4-1 6-7 6-7s-4 4-11 4c-1.8 0-3.5-.5-5-1.5c-1.3-1.2-2-3.3-2-5.5C1 4.5 2.5 2 6.5 2c1 0 2.5 1 4.5 1s3.5-1 4.5-1c4 0 5.5 2.5 5.5 5.5c0 2.2-.7 4.3-2 5.5"/>
        <path d="M12 12c-2 0-4.5 2-4.5 4.5s2.5 4.5 4.5 4.5s4.5-2 4.5-4.5S14 12 12 12z"/>
      </svg>
    ),
  },
};

const App = () => {
  const [originalImage, setOriginalImage] = useState(null);
  const [generatedImage, setGeneratedImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedTheme, setSelectedTheme] = useState(null);

  // Style Lookbook State
  const [fashionStyle, setFashionStyle] = useState(FASHION_STYLES[0]);
  const [customFashionStyle, setCustomFashionStyle] = useState('');
  const [moodStyle, setMoodStyle] = useState(MOOD_STYLES[0]);

  // Hair Styler State
  const [selectedHairstyles, setSelectedHairstyles] = useState([]);
  const [hairColor, setHairColor] = useState('#b58e6f');

  // Modal/UI State
  const [showCamera, setShowCamera] = useState(false);
  const [showDownloadOptions, setShowDownloadOptions] = useState(false);
  
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    let stream = null;
    const startCamera = async () => {
      if (showCamera && videoRef.current) {
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: true });
          videoRef.current.srcObject = stream;
        } catch (err) {
          console.error("Error accessing camera:", err);
          setError("Could not access the camera. Please check permissions.");
          setShowCamera(false);
        }
      }
    };
    startCamera();
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [showCamera]);

  const handleFileChange = (event) => {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          setOriginalImage({
            data: reader.result.split(',')[1],
            mimeType: file.type,
            url: reader.result,
          });
          setGeneratedImage(null);
        }
      };
      reader.readAsDataURL(file);
    }
  };
  
  const takePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const context = canvas.getContext('2d');
      if (context) {
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg');
        setOriginalImage({
          data: dataUrl.split(',')[1],
          mimeType: 'image/jpeg',
          url: dataUrl,
        });
        setGeneratedImage(null);
        setShowCamera(false);
      }
    }
  };

  const handleHairstyleToggle = (style) => {
    setSelectedHairstyles(prev => {
      if (prev.includes(style)) {
        return prev.filter(s => s !== style);
      } else {
        if (prev.length < 6) {
          return [...prev, style];
        }
        return prev;
      }
    });
  };

  const startOver = () => {
    setOriginalImage(null);
    setGeneratedImage(null);
    setError('');
    setSelectedTheme(null);
    setFashionStyle(FASHION_STYLES[0]);
    setMoodStyle(MOOD_STYLES[0]);
    setSelectedHairstyles([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const generateImage = async () => {
    if (!originalImage || !selectedTheme) {
      setError("Please upload an image and select a theme.");
      return;
    }

    setLoading(true);
    setError('');
    setGeneratedImage(null);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      let promptText = '';

      if (selectedTheme === 'style') {
        const finalFashionStyle = fashionStyle === 'Other...' ? customFashionStyle : fashionStyle;
        if (fashionStyle === 'Other...' && !customFashionStyle.trim()) {
            setError("Please enter a custom fashion style.");
            setLoading(false);
            return;
        }
        promptText = `Based on the person in the original image, create a new full-body image of them. They should be wearing a '${finalFashionStyle}' style outfit. The background and overall scene must be changed to be appropriate for this fashion style. The mood of the new photo should be '${moodStyle}'.`;
      } else if (selectedTheme === 'hair') {
         if (selectedHairstyles.length === 0) {
            setError("Please select at least one hairstyle attribute.");
            setLoading(false);
            return;
        }
        promptText = `Change the person's hairstyle to be ${selectedHairstyles.join(' and ')}. The hair color should be ${hairColor}. Keep the person's facial features and expression the same as the original image. The background should remain similar to the original.`;
      }
      
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [
            { inlineData: { data: originalImage.data, mimeType: originalImage.mimeType } },
            { text: promptText },
          ],
        },
        config: { responseModalities: [Modality.IMAGE, Modality.TEXT] },
      });
      
      const imagePart = response.candidates?.[0]?.content?.parts?.find(part => part.inlineData);
      
      if (imagePart) {
        setGeneratedImage(`data:${imagePart.inlineData.mimeType};base64,${imagePart.inlineData.data}`);
      } else {
        const textPart = response.candidates?.[0]?.content?.parts?.find(part => part.text);
        const errorMessage = textPart?.text || "Could not generate image. The model may have refused the request.";
        setError(errorMessage);
      }
    } catch (e) {
      console.error(e);
      setError("An error occurred while generating the image. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = (aspectRatio) => {
    if (!generatedImage) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = generatedImage;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const originalWidth = img.width;
      const originalHeight = img.height;
      const originalRatio = originalWidth / originalHeight;
      const targetRatio = aspectRatio === '9:16' ? 9 / 16 : 1;
      let sx = 0, sy = 0, sWidth = originalWidth, sHeight = originalHeight;

      if (originalRatio > targetRatio) {
        sWidth = originalHeight * targetRatio;
        sx = (originalWidth - sWidth) / 2;
      } else if (originalRatio < targetRatio) {
        sHeight = originalWidth / targetRatio;
        sy = (originalHeight - sHeight) / 2;
      }
      canvas.width = sWidth;
      canvas.height = sHeight;
      ctx.drawImage(img, sx, sy, sWidth, sHeight, 0, 0, sWidth, sHeight);
      const link = document.createElement('a');
      link.download = `generated-image-${aspectRatio.replace(':', 'x')}.jpeg`;
      link.href = canvas.toDataURL('image/jpeg', 0.9);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    };
    setShowDownloadOptions(false);
  };

  return (
    <div className="app-container">
      <main className="main-content">
        {/* Step 1: Your Photo */}
        <section className="step-section">
          <h2 className="step-title">1. Your Photo</h2>
          <div className={`image-uploader ${originalImage ? 'has-image' : ''}`}>
            {originalImage ? (
              <>
                <img src={originalImage.url} alt="Uploaded preview" className="image-preview" />
                <div className="image-actions">
                  <button className="image-action-button" onClick={() => fileInputRef.current?.click()}>
                    CHANGE FILE
                  </button>
                  <button className="image-action-button" onClick={() => setShowCamera(true)}>
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>
                    USE CAMERA
                  </button>
                </div>
              </>
            ) : (
              <div className="upload-placeholder">
                <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="upload-icon"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                <p>Click to upload a file</p>
                <label htmlFor="file-upload" className="upload-label-hidden">Upload</label>
                <span className="separator">or</span>
                <button className="camera-button" onClick={() => setShowCamera(true)}>
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>
                    USE CAMERA
                </button>
              </div>
            )}
             <input id="file-upload" type="file" accept="image/*" onChange={handleFileChange} style={{ display: 'none' }} ref={fileInputRef}/>
          </div>
        </section>

        {/* Step 2: Choose a Theme */}
        <section className="step-section">
          <h2 className="step-title">2. Choose a Theme</h2>
          <div className="theme-grid">
            {Object.values(THEMES).map(theme => (
              <button key={theme.id} className={`theme-card ${selectedTheme === theme.id ? 'active' : ''}`} onClick={() => setSelectedTheme(theme.id)}>
                <div className="theme-icon">{theme.icon}</div>
                <div className="theme-details">
                  <h3>{theme.title}</h3>
                  <p>{theme.description}</p>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Step 3: Customize */}
        {selectedTheme === 'style' && (
          <div className="customize-section">
            <div className="control-group">
              <label>Choose a Fashion Style</label>
              <div className="chip-grid">
                {FASHION_STYLES.map(style => (
                  <button key={style} className={`chip ${fashionStyle === style ? 'active' : ''}`} onClick={() => setFashionStyle(style)}>
                    {style}
                  </button>
                ))}
              </div>
              {fashionStyle === 'Other...' && (
                <input type="text" className="custom-style-input" placeholder="Enter your custom style" value={customFashionStyle} onChange={(e) => setCustomFashionStyle(e.target.value)}/>
              )}
            </div>
             <div className="control-group">
              <label>Change Mood Style</label>
               <div className="chip-grid">
                {MOOD_STYLES.map(style => (
                  <button key={style} className={`chip ${moodStyle === style ? 'active' : ''}`} onClick={() => setMoodStyle(style)}>
                    {style}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {selectedTheme === 'hair' && (
          <div className="customize-section">
            <div className="control-group">
              <div className="label-with-counter">
                <label>Customize Hairstyle</label>
                <span>{selectedHairstyles.length} / 6</span>
              </div>
              <div className="chip-grid">
                {HAIRSTYLES.map(style => (
                  <button key={style} className={`chip ${selectedHairstyles.includes(style) ? 'active' : ''}`} onClick={() => handleHairstyleToggle(style)}>
                    {style}
                  </button>
                ))}
              </div>
            </div>
            <div className="control-group">
              <label htmlFor="hair-color">Hair Color</label>
              <div className="color-picker-wrapper">
                <input type="color" id="hair-color" value={hairColor} onChange={(e) => setHairColor(e.target.value)} />
                <span className="color-preview" style={{ backgroundColor: hairColor }}></span>
              </div>
            </div>
          </div>
        )}

        <button className="generate-button" onClick={generateImage} disabled={loading || !originalImage || !selectedTheme}>
            {loading ? <div className="loader" aria-label="Loading"></div> : 'GENERATE PHOTOS'}
        </button>
        
        {error && <p className="error-message">{error}</p>}
        
        {generatedImage && !loading && (
          <section className="results-section">
             <h2 className="step-title">Your Generated Photos</h2>
             <div className="generated-image-container">
                <img src={generatedImage} alt="Generated" />
             </div>
             <div className="results-actions">
                <button className="start-over-button" onClick={startOver}>START OVER</button>
                <button className="download-album-button" onClick={() => setShowDownloadOptions(true)}>DOWNLOAD ALBUM</button>
             </div>
          </section>
        )}
      </main>

      {showCamera && (
        <div className="camera-modal-overlay">
          <div className="camera-modal">
            <video ref={videoRef} autoPlay playsInline muted className="camera-view"></video>
            <canvas ref={canvasRef} style={{ display: 'none' }}></canvas>
            <div className="camera-controls">
              <button className="capture-button" onClick={takePhoto}>Take Photo</button>
              <button className="cancel-button" onClick={() => setShowCamera(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
      
      {showDownloadOptions && (
        <div className="download-modal-overlay">
          <div className="download-modal">
            <h3>Download Options</h3>
            <div className="download-buttons">
              <button onClick={() => handleDownload('1:1')}>Square (1:1)</button>
              <button onClick={() => handleDownload('9:16')}>Portrait (9:16)</button>
            </div>
            <button className="cancel-button" onClick={() => setShowDownloadOptions(false)}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
};

const root = createRoot(document.getElementById('root'));
root.render(<App />);