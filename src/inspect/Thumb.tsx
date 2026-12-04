import type { GarmentImage } from '../data';
import { GarmentArt, hasArt } from './GarmentArt';

/** Uses the licensed photo once acquired; otherwise the temporary illustration. */
export function GarmentPicture({ image, className }: { image: GarmentImage; className?: string }) {
  if (!image.sourceUrl && hasArt(image.id)) return <GarmentArt imageId={image.id} className={className} />;
  return <img src={image.src} alt="" className={className} draggable={false} />;
}

export function Thumb({ image }: { image: GarmentImage }) {
  return <span className="thumb"><GarmentPicture image={image} /></span>;
}
