"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Sparkles, Download } from "lucide-react";
import Image from "next/image";

export default function ImagesPage() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedImages, setGeneratedImages] = useState<any[]>([]);
  const [prompt, setPrompt] = useState("");

  const handleGenerateImage = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsGenerating(true);

    // TODO: Call API endpoint
    console.log("Generating image with prompt:", prompt);

    // Simulate API call
    setTimeout(() => {
      const newImage = {
        id: Date.now(),
        prompt,
        url: `https://placehold.co/512x512/6366f1/ffffff?text=${encodeURIComponent(prompt.slice(0, 20))}`,
        createdAt: new Date().toISOString(),
      };
      setGeneratedImages([newImage, ...generatedImages]);
      setIsGenerating(false);
      setPrompt("");
    }, 3000);
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Nano Banana Images</h1>
        <p className="mt-2 text-gray-600">
          Generate professional images with Gemini AI and automatic SynthID watermarking
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Generator Form */}
        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle>Generate New Image</CardTitle>
              <CardDescription>
                Describe the image you want to create
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleGenerateImage} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="prompt">Image Description</Label>
                  <Textarea
                    id="prompt"
                    name="prompt"
                    placeholder="A modern office with laptops and coffee cups, professional lighting, business setting..."
                    rows={6}
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    required
                    className="resize-none"
                  />
                  <p className="text-xs text-gray-500">
                    Be specific and descriptive for best results
                  </p>
                </div>

                <Button
                  type="submit"
                  className="w-full"
                  disabled={isGenerating || !prompt.trim()}
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Sparkles className="mr-2 h-4 w-4" />
                      Generate Image
                    </>
                  )}
                </Button>
              </form>

              <div className="mt-6 space-y-3 rounded-lg bg-purple-50 p-4">
                <h4 className="font-semibold text-sm text-purple-900">Features</h4>
                <ul className="space-y-2 text-xs text-purple-800">
                  <li className="flex items-start">
                    <span className="mr-2">✓</span>
                    <span>Powered by Google Gemini AI</span>
                  </li>
                  <li className="flex items-start">
                    <span className="mr-2">✓</span>
                    <span>Automatic SynthID watermarking</span>
                  </li>
                  <li className="flex items-start">
                    <span className="mr-2">✓</span>
                    <span>High-resolution 1024x1024 output</span>
                  </li>
                  <li className="flex items-start">
                    <span className="mr-2">✓</span>
                    <span>LinkedIn-optimized aspect ratios</span>
                  </li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Generated Images Gallery */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Your Generated Images</CardTitle>
              <CardDescription>
                {generatedImages.length === 0
                  ? "Your generated images will appear here"
                  : `${generatedImages.length} images generated`}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {generatedImages.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <div className="rounded-full bg-purple-100 p-6">
                    <Sparkles className="h-12 w-12 text-purple-600" />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-gray-900">
                    No images yet
                  </h3>
                  <p className="mt-2 text-sm text-gray-600 max-w-sm">
                    Generate your first AI-powered image using the form on the left.
                    Perfect for LinkedIn posts and ad campaigns.
                  </p>
                </div>
              ) : (
                <div className="grid gap-6 sm:grid-cols-2">
                  {generatedImages.map((image) => (
                    <div
                      key={image.id}
                      className="group relative overflow-hidden rounded-lg border bg-white shadow-sm transition-shadow hover:shadow-md"
                    >
                      <div className="aspect-square relative bg-gray-100">
                        <Image
                          src={image.url}
                          alt={image.prompt}
                          fill
                          className="object-cover"
                        />
                      </div>
                      <div className="p-4">
                        <p className="text-sm text-gray-700 line-clamp-2">
                          {image.prompt}
                        </p>
                        <div className="mt-3 flex items-center justify-between">
                          <span className="text-xs text-gray-500">
                            {new Date(image.createdAt).toLocaleDateString()}
                          </span>
                          <Button size="sm" variant="outline">
                            <Download className="mr-1 h-3 w-3" />
                            Download
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
