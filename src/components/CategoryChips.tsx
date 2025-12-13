import { useState } from "react";
import { Category } from "@/types/video";
import { Plus, X } from "lucide-react";

interface CategoryChipsProps {
  categories: Category[];
  selectedCategory: string;
  onSelectCategory: (categoryId: string) => void;
}

const CategoryChips = ({ categories, selectedCategory, onSelectCategory }: CategoryChipsProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const visibleCount = 6;
  
  const visibleCategories = isExpanded ? categories : categories.slice(0, visibleCount);
  const hasMore = categories.length > visibleCount;

  return (
    <div className="sticky top-14 z-40 bg-background py-3 border-b border-border">
      <div className="flex gap-3 px-4 overflow-x-auto hide-scrollbar flex-wrap">
        {visibleCategories.map((category) => (
          <button
            key={category.id}
            onClick={() => onSelectCategory(category.id)}
            className={`chip ${selectedCategory === category.id ? "chip-active" : "hover:bg-accent"}`}
          >
            {category.name}
          </button>
        ))}
        {hasMore && (
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="chip hover:bg-accent flex items-center gap-1"
          >
            {isExpanded ? (
              <>
                <X size={14} />
                Menos
              </>
            ) : (
              <>
                <Plus size={14} />
                Mais
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
};

export default CategoryChips;
