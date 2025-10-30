
import React, { useState, useCallback } from 'react';
import { ImageUploader } from './components/ImageUploader';
import { GeneratedImageGallery } from './components/GeneratedImageGallery';
import { PersonIcon } from './components/icons/PersonIcon';
import { DollIcon } from './components/icons/DollIcon';
import { Spinner } from './components/icons/Spinner';
import { generatePromotionalImages } from './services/geminiService';
import type { ImageFile, AspectRatio } from './types';

const backgroundOptions = {
    // Beaches & Water
    'A beautiful white sand beach with turquoise water and palm trees': 'Tropical Beach',
    'An infinity pool at a luxury resort overlooking the ocean at sunset': 'Sunset Infinity Pool',
    'On the deck of a luxurious yacht sailing on a calm, blue sea': 'Yacht Deck',

    // Urban & City
    'A vibrant, bustling street in Tokyo at night, with glowing neon signs': 'Tokyo Night Street',
    'A charming, cobblestone street in a historic European city like Rome': 'European Cobblestone Street',
    'A futuristic cityscape with flying vehicles and sleek, towering skyscrapers': 'Futuristic City',
    'At a fun, colorful amusement park with a carousel and roller coaster in the background': 'Amusement Park',

    // Nature & Outdoors
    'A lush green field with the Eiffel Tower in the background, Paris, France': 'Eiffel Tower Park',
    'A majestic mountain landscape at sunrise with misty, snow-capped peaks': 'Misty Mountains',
    'An outdoor flower garden bursting with thousands of colorful blooms': 'Vibrant Flower Garden',
    'A whimsical, magical forest with glowing mushrooms and sparkling fairy lights': 'Enchanted Forest',

    // Indoors & Cozy
    'A cozy indoor living room with a fireplace and a comfortable sofa': 'Cozy Living Room',
    'A stylish, modern bedroom with large windows and soft, ambient lighting': 'Modern Bedroom',
    'A rustic, charming library with floor-to-ceiling bookshelves and leather armchairs': 'Grand Library',
    'Inside a modern, minimalist art gallery with large abstract paintings on the walls': 'Art Gallery',
    
    // New Additions
    'Inside a grand ballroom with sparkling crystal chandeliers and a polished marble floor': 'Grand Ballroom',
    'On a red carpet at a glamorous movie premiere event with flashing cameras in the background': 'Movie Premiere Red Carpet',
    'A serene Japanese Zen garden with a koi pond, stone lanterns, and cherry blossom trees': 'Japanese Zen Garden',
    'In a hot air balloon floating over the unique rock formations of Cappadocia, Turkey, at sunrise': 'Cappadocia Hot Air Balloon',
    'Under the magical glow of the Northern Lights (Aurora Borealis) in a snowy, tranquil landscape': 'Northern Lights',
    'On a scenic viewpoint at the edge of the Grand Canyon during a golden sunset': 'Grand Canyon Sunset',
    'Amidst the iconic white and blue dome buildings of Santorini, Greece, overlooking the Aegean Sea': 'Santorini, Greece',
    'In a rustic Italian vineyard with rows of grapevines and rolling Tuscan hills behind': 'Tuscan Vineyard',
    'Inside a cozy, oversized blanket fort, illuminated by warm, twinkling fairy lights': 'Cozy Blanket Fort',
    'A vibrant and colorful candy store, surrounded by floor-to-ceiling shelves of sweets and lollipops': 'Colorful Candy Store',

    // Indonesian Locations
    'Overlooking the limestone karsts and turquoise waters of Raja Ampat, Indonesia': 'Raja Ampat, Indonesia',
    'At the edge of the crater of Mount Bromo at sunrise, with volcanic smoke': 'Mount Bromo Sunrise',
    'Amongst the lush, terraced rice paddies of Ubud, Bali': 'Bali Rice Terraces',
    'On the unique pink sand beach of Komodo Island, Indonesia': 'Komodo Pink Beach',
    'In front of the ancient Borobudur Temple at dawn with morning mist': 'Borobudur Temple Dawn',
};

const aspectRatioOptions: { value: AspectRatio, name: string }[] = [
    { value: '9:16', name: '9:16 (Vertical)' },
    { value: '16:9', name: '16:9 (Horizontal)' },
    { value: '1:1', name: '1:1 (Square)' },
];


const App: React.FC = () => {
  const [modelImage, setModelImage] = useState<ImageFile | null>(null);
  const [dollImage, setDollImage] = useState<ImageFile | null>(null);
  const [background, setBackground] = useState<string>(Object.keys(backgroundOptions)[0]);
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('9:16');
  const [generatedImages, setGeneratedImages] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = useCallback(async () => {
    if (!modelImage || !dollImage) {
      setError('Please upload both a model and a doll image.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setGeneratedImages([]);

    try {
      const images = await generatePromotionalImages(modelImage, dollImage, background, aspectRatio);
      setGeneratedImages(images);
    } catch (err) {
      console.error(err);
      setError('Failed to generate images. Please check the console for details.');
    } finally {
      setIsLoading(false);
    }
  }, [modelImage, dollImage, background, aspectRatio]);

  const processImageTo9x16 = (dataUrl: string, mimeType: string): Promise<ImageFile> => {
    return new Promise((resolve, reject) => {
        const image = new Image();
        image.src = dataUrl;
        image.onload = () => {
            const canvas = document.createElement('canvas');
            const targetAspectRatio = 9 / 16;

            // Use a fixed high-resolution canvas for quality
            const canvasWidth = 720;
            const canvasHeight = 1280;
            canvas.width = canvasWidth;
            canvas.height = canvasHeight;

            const ctx = canvas.getContext('2d');
            if (!ctx) {
                return reject(new Error('Could not get canvas context'));
            }

            // Fill background with black
            ctx.fillStyle = 'black';
            ctx.fillRect(0, 0, canvasWidth, canvasHeight);

            // Calculate new dimensions to fit the image inside the canvas
            const imageAspectRatio = image.width / image.height;
            let drawWidth = canvasWidth;
            let drawHeight = canvasHeight;

            if (imageAspectRatio > targetAspectRatio) {
                // Image is wider than target, fit to width
                drawHeight = canvasWidth / imageAspectRatio;
            } else {
                // Image is taller than or equal to target, fit to height
                drawWidth = canvasHeight * imageAspectRatio;
            }

            const x = (canvasWidth - drawWidth) / 2;
            const y = (canvasHeight - drawHeight) / 2;

            ctx.drawImage(image, x, y, drawWidth, drawHeight);

            const newDataUrl = canvas.toDataURL(mimeType, 0.95);
            
            resolve({
                base64: newDataUrl.split(',')[1],
                mimeType: mimeType,
                previewUrl: newDataUrl
            });
        };
        image.onerror = (error) => {
            console.error('Error loading image for processing:', error);
            reject(new Error('Could not load image for processing.'));
        };
    });
  };

  const fileHandler = async (file: File, callback: (result: ImageFile) => void) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = async () => {
        try {
            const originalDataUrl = reader.result as string;
            const processedImage = await processImageTo9x16(originalDataUrl, file.type);
            callback(processedImage);
        } catch (processError) {
             console.error('Error processing image:', processError);
             setError((processError as Error).message || 'An unknown error occurred during image processing.');
        }
    };
    reader.onerror = (error) => {
      console.error('Error converting file to base64:', error);
      setError('Could not read the selected file.');
    };
  };

  const handleModelImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      fileHandler(e.target.files[0], setModelImage);
    }
  };

  const handleDollImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      fileHandler(e.target.files[0], setDollImage);
    }
  };
  
  const downloadImage = (dataUrl: string, filename: string) => {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadSingle = (imageUrl: string, index: number) => {
    downloadImage(imageUrl, `promo-doll-pose-${index + 1}.png`);
  };

  const handleDownloadAll = () => {
    generatedImages.forEach((imageUrl, index) => {
        downloadImage(imageUrl, `promo-doll-pose-${index + 1}.png`);
    });
  };


  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-900 to-black flex flex-col items-center p-4 sm:p-8 text-gray-200">
      <main className="container mx-auto max-w-6xl w-full">
        <header className="text-center mb-8">
          <h1 className="text-4xl sm:text-5xl font-extrabold text-gray-100 tracking-tight">
            Jumbo Doll <span className="text-pink-500">Promo Shot</span> Generator
          </h1>
          <p className="mt-2 text-lg text-gray-400 max-w-2xl mx-auto">
            Create stunning, realistic promotional images of your jumbo dolls in seconds.
          </p>
        </header>

        <div className="bg-gray-800/50 backdrop-blur-sm rounded-2xl shadow-lg p-6 sm:p-8 border border-gray-700">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 mb-6">
            <ImageUploader
              id="model-uploader"
              title="Upload Model"
              icon={<PersonIcon />}
              imagePreviewUrl={modelImage?.previewUrl}
              onChange={handleModelImageChange}
              aspectRatio={aspectRatio}
            />
            <ImageUploader
              id="doll-uploader"
              title="Upload Jumbo Doll"
              icon={<DollIcon />}
              imagePreviewUrl={dollImage?.previewUrl}
              onChange={handleDollImageChange}
              aspectRatio={aspectRatio}
            />
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 mb-8">
            <div>
                <label htmlFor="background-selector" className="block text-lg font-semibold text-gray-300 mb-2 text-center">
                    Choose a Background
                </label>
                <select
                    id="background-selector"
                    value={background}
                    onChange={(e) => setBackground(e.target.value)}
                    className="w-full p-3 border border-gray-600 rounded-lg bg-gray-700 text-white focus:ring-pink-500 focus:border-pink-500"
                >
                    {Object.entries(backgroundOptions).map(([value, name]) => (
                        <option key={value} value={value}>{name}</option>
                    ))}
                </select>
            </div>
            <div>
                <label htmlFor="ratio-selector" className="block text-lg font-semibold text-gray-300 mb-2 text-center">
                    Choose an Aspect Ratio
                </label>
                <select
                    id="ratio-selector"
                    value={aspectRatio}
                    onChange={(e) => setAspectRatio(e.target.value as AspectRatio)}
                    className="w-full p-3 border border-gray-600 rounded-lg bg-gray-700 text-white focus:ring-pink-500 focus:border-pink-500"
                >
                    {aspectRatioOptions.map(({ value, name }) => (
                        <option key={value} value={value}>{name}</option>
                    ))}
                </select>
            </div>
          </div>

          <div className="text-center">
            <button
              onClick={handleGenerate}
              disabled={!modelImage || !dollImage || isLoading}
              className="relative inline-flex items-center justify-center px-10 py-4 text-lg font-bold text-white bg-pink-500 rounded-full hover:bg-pink-600 disabled:bg-gray-600 disabled:cursor-not-allowed transition-all duration-300 ease-in-out transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-pink-300 shadow-md"
            >
              {isLoading ? (
                <>
                  <Spinner />
                  Generating...
                </>
              ) : (
                'Generate 6 Poses'
              )}
            </button>
          </div>

          {error && (
            <div className="mt-6 text-center text-red-400 bg-red-500/10 p-3 rounded-lg border border-red-500/30">
              <p>{error}</p>
            </div>
          )}
        </div>
        
        {generatedImages.length > 0 && !isLoading && (
            <div className="text-center mt-8 flex flex-col sm:flex-row justify-center items-center gap-4">
                <button
                    onClick={handleDownloadAll}
                    className="inline-flex items-center justify-center px-8 py-3 text-md font-bold text-white bg-green-500 rounded-full hover:bg-green-600 transition-all duration-300 ease-in-out transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-green-300 shadow-md"
                >
                    Download All
                </button>
                <button
                    onClick={handleGenerate}
                    className="inline-flex items-center justify-center px-8 py-3 text-md font-bold text-pink-500 bg-transparent border-2 border-pink-500 rounded-full hover:bg-pink-500/10 transition-all duration-300 ease-in-out transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-pink-800 shadow-md"
                >
                    Generate Again
                </button>
            </div>
        )}

        <GeneratedImageGallery images={generatedImages} isLoading={isLoading} onDownload={handleDownloadSingle} aspectRatio={aspectRatio}/>
      </main>

      <footer className="text-center mt-12 text-gray-400">
        <p>Powered by Gemini API</p>
      </footer>
    </div>
  );
};

export default App;
