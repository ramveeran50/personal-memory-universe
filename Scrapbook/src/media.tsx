import { useState, type ImgHTMLAttributes } from 'react'
import { ImageOff } from 'lucide-react'

export function SafeImage({ src, alt, className, ...props }: ImgHTMLAttributes<HTMLImageElement>) {
  const [failed, setFailed] = useState<string>()
  if (!src || failed === src) return <span className={['image-fallback', className].filter(Boolean).join(' ')} role={alt ? 'img' : undefined} aria-label={alt ? alt + ' — image unavailable' : undefined}><ImageOff size={24} aria-hidden="true"/><span>Image unavailable</span></span>
  return <img {...props} src={src} alt={alt} className={className} referrerPolicy="no-referrer" onError={() => setFailed(src)}/>
}
