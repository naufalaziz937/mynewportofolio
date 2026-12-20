import Image from "next/image";
import { art } from "@/lib/content";
export function Art({
  name,
  alt = "",
  className = "",
  priority = false,
}: {
  name: string;
  alt?: string;
  className?: string;
  priority?: boolean;
}) {
  const known = art.includes(name);
  return (
    <Image
      unoptimized
      width={500}
      height={500}
      priority={priority}
      className={"h-auto " + className}
      alt={alt}
      src={known ? "/stickers/" + name + ".svg" : name}
    />
  );
}
