import { motion } from 'framer-motion';
import { PlayCircle } from 'lucide-react';
import { PageHeader } from '@/components/ui';

interface GalleryVideo {
  src: string;
  poster: string;
  title: string;
  description: string;
}

const VIDEOS: GalleryVideo[] = [
  {
    src: 'videos/video1.mp4',
    poster: '/crops/wheat.jpg',
    title: 'Farming Techniques Overview',
    description:
      'An overview of practical farming techniques for everyday use in the field.',
  },
  {
    src: 'videos/video2.mp4',
    poster: '/crops/rice.jpg',
    title: 'Crop Care and Maintenance',
    description:
      'Tips on caring for crops through the growing season, from sowing to harvest.',
  },
  {
    src: 'videos/video3.mp4',
    poster: '/crops/tomato.jpg',
    title: 'Harvest and Post-Harvest',
    description:
      'Guidance on harvesting crops and storing produce safely after harvest.',
  },
];

export default function VideoGallery() {
  return (
    <div>
      <PageHeader
        translatable
        title="Video Gallery"
        subtitle="Watch our farming videos directly here. Play, pause, adjust volume, seek and go fullscreen without leaving the site."
      />

      <section className="container-page py-12 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {VIDEOS.map((video, index) => (
            <motion.article
              key={video.src}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: index * 0.08 }}
              className="card overflow-hidden flex flex-col"
            >
              <div className="relative bg-black aspect-video">
                <video
                  src={video.src}
                  poster={video.poster}
                  controls
                  playsInline
                  preload="metadata"
                  className="w-full h-full object-contain bg-black"
                  title={video.title}
                >
                  Your browser does not support the video tag.
                </video>
              </div>

              <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-center gap-2 mb-2">
                  <PlayCircle className="w-5 h-5 text-primary-700 shrink-0" />
                  <h3 className="text-lg font-semibold text-ink">{video.title}</h3>
                </div>
                <p className="text-sm text-muted leading-relaxed">
                  {video.description}
                </p>
              </div>
            </motion.article>
          ))}
        </div>

        <p className="mt-10 text-xs text-muted text-center">
          Place your three MP4 files in the project folder as videos/video1.mp4,
          videos/video2.mp4 and videos/video3.mp4.
        </p>
      </section>
    </div>
  );
}