import ReviewCard from './ReviewCard';
import type { ReviewData } from './ReviewCard';

export default function ReviewsGrid({ reviews }: { reviews: ReviewData[] }) {
    return (
        <div className="columns-1 gap-6 md:columns-2 lg:columns-3">
            {reviews.map(review => (
                <ReviewCard key={review.id} review={review} />
            ))}
        </div>
    );
}
