type QuickStatItemProps = {
  title: string;
  item: string | number;
};

const QuickStatItem = ({ title, item }: QuickStatItemProps) => {
  return (
    <div className="flex flex-col items-center justify-center text-center rounded-xl border border-base-300 p-3 text-base-content gap-1 w-full">
      <p className="font-bold text-base-content">{item}</p>
      <p className="text-xs opacity-70">{title}</p>
    </div>
  );
};

export default QuickStatItem;
