import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { renderCanvas } from "@/components/ui/canvas";
import { Plus } from "lucide-react";
import tiktokImg from "@/assets/tik-tok.png";
import youtubeImg from "@/assets/youtube.png";

export const HeroCanvas: React.FC = () => {
  useEffect(() => {
    renderCanvas();
  }, []);

  return (
    <section id="home" className="relative overflow-hidden">
      <div className="animation-delay-8 animate-fadeIn mt-20 flex flex-col items-center justify-center px-4 text-center md:mt-20 relative z-10">
        <div className="mb-10 mt-10 md:mt-20">
          <div className="px-2">
            <div className="relative mx-auto h-full max-w-5xl border border-primary/20 bg-background/60 p-6 backdrop-blur [mask-image:radial-gradient(800rem_96rem_at_center,white,transparent)] md:px-12 md:py-16">
              <h1 className="select-none px-3 py-2 text-center text-4xl font-semibold leading-tight tracking-tight md:text-6xl lg:text-7xl">
                <span className="relative inline-flex items-center justify-center">
                  <Plus
                    strokeWidth={4}
                    className="text-primary absolute -left-5 -top-5 h-8 w-8"
                  />
                  <Plus
                    strokeWidth={4}
                    className="text-primary absolute -bottom-5 -left-5 h-8 w-8"
                  />
                  <Plus
                    strokeWidth={4}
                    className="text-primary absolute -right-5 -top-5 h-8 w-8"
                  />
                  <Plus
                    strokeWidth={4}
                    className="text-primary absolute -bottom-5 -right-5 h-8 w-8"
                  />
                  A smarter way to pay for real creator attention.
                </span>
              </h1>
              <div className="mt-4 flex items-center justify-center gap-1">
                <span className="relative flex h-3 w-3 items-center justify-center">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-500 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-green-500" />
                </span>
                <p className="text-xs text-green-500">Available now</p>
              </div>
            </div>
          </div>

          <div className="mt-8 grid gap-8 md:grid-cols-[minmax(0,2fr)_minmax(0,1.5fr)] md:items-center">
            <div>
              <h2 className="text-2xl md:text-3xl font-semibold">
                For brands and creators who care about performance.
              </h2>
              <p className="mx-auto mt-3 max-w-2xl px-2 text-sm text-primary/70 md:px-0 lg:text-base">
                Brands launch pay-per-view campaigns across TikTok and YouTube. Creators
                pick briefs that match their style, post in their own voice, and get
                paid automatically for verified views.
              </p>
              <p className="mx-auto mt-3 max-w-2xl px-2 text-xs text-primary/60 md:px-0 lg:text-sm">
                No retainers, no complicated contracts — just clear budgets, caps per
                creator, and transparent earnings.
              </p>

              <div className="mt-6 flex justify-center gap-2 md:justify-start">
                <Link to="/dashboard">
                  <Button variant="default" size="lg">
                    Start a brand campaign
                  </Button>
                </Link>
                <Link to="/opportunities">
                  <Button variant="outline" size="lg">
                    Find creator gigs
                  </Button>
                </Link>
              </div>
            </div>

            <div className="flex items-center justify-center gap-6 px-4 md:px-0">
              <div className="flex flex-col items-center gap-2">
                <div className="overflow-hidden rounded-xl border bg-background/80 p-2 shadow-sm">
                  <img
                    src={tiktokImg}
                    alt="TikTok campaign preview"
                    className="h-24 w-24 object-contain sm:h-28 sm:w-28"
                  />
                </div>
                <p className="text-xs text-primary/70">TikTok UGC campaigns</p>
              </div>

              <div className="flex flex-col items-center gap-2">
                <div className="overflow-hidden rounded-xl border bg-background/80 p-2 shadow-sm">
                  <img
                    src={youtubeImg}
                    alt="YouTube Shorts campaign preview"
                    className="h-24 w-24 object-contain sm:h-28 sm:w-28"
                  />
                </div>
                <p className="text-xs text-primary/70">YouTube Shorts integrations</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <canvas
        className="pointer-events-none absolute inset-0 mx-auto bg-background"
        id="canvas"
      />
    </section>
  );
};

export default HeroCanvas;
