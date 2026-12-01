import type { ComponentProps, Ref } from 'react';
import PaintingCard from './PaintingCard';

type Painting = ComponentProps<typeof PaintingCard>['painting'];

export default function GalleryWall({ paintings, eager = false, ref }: {
    paintings: Painting[];
    eager?: boolean;
    ref?: Ref<HTMLUListElement>;
}) {
    return (
        <ul ref={ref} className="gallery-hang" role="list">
            {paintings.map((painting, index) => (
                <li key={painting.id}>
                    <PaintingCard painting={painting} eager={eager && index === 0} />
                </li>
            ))}
        </ul>
    );
}
