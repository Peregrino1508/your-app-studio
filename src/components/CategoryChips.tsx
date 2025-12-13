import { Category } from "@/types/video";

interface CategoryChipsProps {
  categories: Category[];
  selectedCategory: string;
  onSelectCategory: (categoryId: string) => void;
}

const CategoryChips = ({ categories, selectedCategory, onSelectCategory }: CategoryChipsProps) => {
  return (
    <div className="sticky top-14 z-40 bg-background py-3 border-b border-border">
      <div className="flex gap-3 px-4 overflow-x-auto hide-scrollbar">
        {categories.map((category) => (
          <button
            key={category.id}
            onClick={() => onSelectCategory(category.id)}
            className={`chip ${selectedCategory === category.id ? "chip-active" : "hover:bg-accent"}`}
          >
            {category.name}
          </button>
        ))}
      </div>
    </div>
  );
};

export default CategoryChips;
