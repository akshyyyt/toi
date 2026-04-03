import { useState, useMemo } from 'react'
import OpenAI from 'openai'
import './App.css'

function App() {
  const [modelType, setModelType] = useState('image') // 'text' or 'image'
  const [prompt, setPrompt] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)

  // Initialize OpenAI client for text generation
  const client = useMemo(() => {
    const token = import.meta.env.VITE_HF_TOKEN;
    if (!token) return null;
    return new OpenAI({
      baseURL: "https://router.huggingface.co/v1",
      apiKey: token,
      dangerouslyAllowBrowser: true // Required for client-side API calls
    });
  }, []);

  // Image generation logic (fetch-based as per previous working setup)
  async function queryImage(data) {
    const token = import.meta.env.VITE_HF_TOKEN;
    if (!token) throw new Error("Hugging Face token is missing in .env");

    const response = await fetch(
      "https://router.huggingface.co/nscale/v1/images/generations",
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        method: "POST",
        body: JSON.stringify(data),
      }
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `API Error: ${response.status}`);
    }

    return await response.json();
  }

  const handleGenerate = async () => {
    if (!prompt.trim()) return

    setIsGenerating(true)
    setError(null)
    setResult(null)

    try {
      if (modelType === 'image') {
        const responseBody = await queryImage({
          response_format: "b64_json",
          prompt: prompt,
          model: "stabilityai/stable-diffusion-xl-base-1.0",
        });

        if (responseBody.data && responseBody.data[0]?.b64_json) {
          setResult(`data:image/png;base64,${responseBody.data[0].b64_json}`);
        } else {
          throw new Error("Invalid image response format.");
        }
      } else {
        if (!client) throw new Error("Hugging Face token is missing in .env");

        const chatCompletion = await client.chat.completions.create({
          model: "Qwen/Qwen3-4B-Instruct-2507:nscale",
          messages: [{ role: "user", content: prompt }],
        });

        setResult(chatCompletion.choices[0].message.content);
      }
    } catch (err) {
      console.error("Generation failed:", err);
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <main className="container">
      {/* Decorative Glow Elements */}
      <div className="bg-glow top-left"></div>
      <div className="bg-glow bottom-right"></div>
      
      <header className="header">
        <h1 className="title">
          <span className="gradient-text">Nova</span> {modelType === 'image' ? 'Image' : 'Chat'}
        </h1>
        <p className="subtitle">
          {modelType === 'image' 
            ? 'High-fidelity AI image generation powered by Hugging Face.'
            : 'Intelligent AI conversations powered by Qwen.'}
        </p>
      </header>

      <section className="generator-card">
        <div className="model-toggle">
          <button 
            className={`toggle-btn ${modelType === 'image' ? 'active' : ''}`}
            onClick={() => { setModelType('image'); setResult(null); setError(null); }}
          >
            Image
          </button>
          <button 
            className={`toggle-btn ${modelType === 'text' ? 'active' : ''}`}
            onClick={() => { setModelType('text'); setResult(null); setError(null); }}
          >
            Chat
          </button>
        </div>

        <div className="input-group">
          <textarea 
            className="prompt-input"
            placeholder={modelType === 'image' 
              ? "Describe the image you want to create..." 
              : "Ask me anything..."}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows="4"
          />
          <button 
            className={`generate-btn ${isGenerating ? 'loading' : ''}`}
            onClick={handleGenerate}
            disabled={isGenerating || !prompt.trim()}
          >
            {isGenerating ? (
              <span className="loader"></span>
            ) : (
              modelType === 'image' ? 'Create Image' : 'Send Message'
            )}
          </button>
        </div>
      </section>

      <section className="result-section">
        {error && (
          <div className="error-message fade-in">
            <span className="error-icon">⚠️</span>
            <p>{error}</p>
          </div>
        )}

        {isGenerating && (
          <div className="status-message">
            <p>{modelType === 'image' ? 'Visualizing your imagination...' : 'Thinking...'}</p>
          </div>
        )}

        {result && !isGenerating && (
          <div className="result-container fade-in">
            {modelType === 'image' ? (
              <div className="image-result">
                <img src={result} alt="Generated AI content" className="generated-img" />
                <div className="result-actions">
                  <a href={result} download="nova-image.png" className="download-btn">Download</a>
                  <button className="download-btn" onClick={() => window.open(result, '_blank')}>View Full</button>
                </div>
              </div>
            ) : (
              <div className="text-result">
                <p>{result}</p>
                <button className="copy-btn" onClick={() => {
                  navigator.clipboard.writeText(result);
                  alert('Copied to clipboard!');
                }}>Copy Text</button>
              </div>
            )}
          </div>
        )}
      </section>
    </main>
  )
}

export default App





