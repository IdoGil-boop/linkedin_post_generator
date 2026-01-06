export default function Home() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <h1 className="text-5xl font-bold text-gray-900 mb-6">
          LinkedIn Marketing Agent
        </h1>
        <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
          Automate your LinkedIn marketing with AI-powered content generation,
          Nano Banana image creation, and intelligent campaign management.
        </p>
        <div className="flex gap-4 justify-center">
          <a
            href="/api/auth/signin"
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Get Started
          </a>
          <a
            href="https://github.com"
            className="px-6 py-3 bg-gray-200 text-gray-900 rounded-lg hover:bg-gray-300 transition-colors"
          >
            Documentation
          </a>
        </div>

        <div className="mt-16 grid md:grid-cols-3 gap-8 text-left">
          <div className="p-6 bg-white rounded-lg shadow-sm">
            <h3 className="text-lg font-semibold mb-2">🎨 Nano Banana Images</h3>
            <p className="text-gray-600 text-sm">
              Generate professional images with Gemini AI, including automatic SynthID watermarking
            </p>
          </div>
          <div className="p-6 bg-white rounded-lg shadow-sm">
            <h3 className="text-lg font-semibold mb-2">📊 Campaign Builder</h3>
            <p className="text-gray-600 text-sm">
              Create LinkedIn ad campaigns with targeting validation and bid guidance
            </p>
          </div>
          <div className="p-6 bg-white rounded-lg shadow-sm">
            <h3 className="text-lg font-semibold mb-2">📈 Analytics & Guardrails</h3>
            <p className="text-gray-600 text-sm">
              Monitor performance with automatic budget controls and spend alerts
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
