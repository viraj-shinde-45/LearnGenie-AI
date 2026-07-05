import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { useGetFlashcardSet, useUpdateFlashcardStatus, getGetFlashcardSetQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ArrowLeft, RotateCw, CheckCircle2, Bookmark, BookmarkCheck, ArrowRight, ArrowLeft as ArrowLeftIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";

export default function FlashcardDetail() {
  const { id } = useParams();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  
  const { data: set, isLoading } = useGetFlashcardSet(parseInt(id!), {
    query: { enabled: !!id, queryKey: getGetFlashcardSetQueryKey(parseInt(id!)) }
  });
  
  const updateStatus = useUpdateFlashcardStatus();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  if (isLoading || !set) {
    return <div className="p-8 max-w-2xl mx-auto"><Skeleton className="h-[400px] w-full" /></div>;
  }

  const cards = set.cards || [];
  const currentCard = cards[currentIndex];
  
  if (!currentCard) {
    return (
      <div className="text-center py-20">
        <h2 className="text-2xl font-bold mb-4">No cards found in this set.</h2>
        <Button onClick={() => setLocation("/flashcards")}>Go Back</Button>
      </div>
    );
  }

  const progress = cards.length > 0 ? (set.learnedCards / set.totalCards) * 100 : 0;

  const handleNext = () => {
    setIsFlipped(false);
    setTimeout(() => {
      setCurrentIndex((prev) => (prev + 1) % cards.length);
    }, 150);
  };

  const handlePrev = () => {
    setIsFlipped(false);
    setTimeout(() => {
      setCurrentIndex((prev) => (prev - 1 + cards.length) % cards.length);
    }, 150);
  };

  const handleToggleLearned = (e: React.MouseEvent) => {
    e.stopPropagation();
    updateStatus.mutate({
      id: currentCard.id,
      data: { isLearned: !currentCard.isLearned }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetFlashcardSetQueryKey(set.id) });
        if (!currentCard.isLearned) {
          toast.success("Marked as learned!");
          handleNext();
        }
      }
    });
  };

  const handleToggleBookmark = (e: React.MouseEvent) => {
    e.stopPropagation();
    updateStatus.mutate({
      id: currentCard.id,
      data: { isBookmarked: !currentCard.isBookmarked }
    }, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetFlashcardSetQueryKey(set.id) })
    });
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={() => setLocation("/flashcards")} className="gap-2">
          <ArrowLeft className="h-4 w-4" /> Back to Sets
        </Button>
        <div className="text-sm font-medium bg-muted px-3 py-1 rounded-md">
          {currentIndex + 1} / {cards.length}
        </div>
      </div>

      <div className="mb-8">
        <h1 className="text-2xl font-bold mb-2">{set.title}</h1>
        <div className="flex items-center justify-between text-sm text-muted-foreground mb-2">
          <span>Mastery Progress</span>
          <span>{Math.round(progress)}%</span>
        </div>
        <Progress value={progress} className="h-2" />
      </div>

      <div className="relative h-[400px] w-full perspective-1000">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentIndex + (isFlipped ? '-flipped' : '')}
            initial={{ opacity: 0, rotateY: isFlipped ? -90 : 90, scale: 0.9 }}
            animate={{ opacity: 1, rotateY: 0, scale: 1 }}
            exit={{ opacity: 0, rotateY: isFlipped ? 90 : -90, scale: 0.9 }}
            transition={{ duration: 0.3, type: "spring", stiffness: 200, damping: 20 }}
            className="absolute inset-0 w-full h-full cursor-pointer transform-style-3d"
            onClick={() => setIsFlipped(!isFlipped)}
          >
            <div className={`
              w-full h-full p-8 md:p-12 rounded-2xl border-2 shadow-lg flex flex-col bg-card
              ${currentCard.isLearned ? 'border-primary/50' : 'border-border'}
            `}>
              <div className="flex justify-between items-start mb-4">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  {isFlipped ? "Back" : "Front"}
                </span>
                <Button 
                  variant="ghost" 
                  size="icon"
                  className="h-8 w-8 -mt-2 -mr-2"
                  onClick={handleToggleBookmark}
                >
                  {currentCard.isBookmarked ? (
                    <BookmarkCheck className="h-5 w-5 text-accent fill-accent" />
                  ) : (
                    <Bookmark className="h-5 w-5 text-muted-foreground hover:text-accent" />
                  )}
                </Button>
              </div>
              
              <div className="flex-1 flex items-center justify-center text-center">
                <p className="text-2xl md:text-3xl font-medium leading-relaxed">
                  {isFlipped ? currentCard.back : currentCard.front}
                </p>
              </div>

              <div className="mt-4 flex justify-center text-muted-foreground opacity-50 text-sm">
                <RotateCw className="h-4 w-4 mr-2" /> Click to flip
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="flex items-center justify-between pt-6">
        <Button variant="outline" size="lg" onClick={handlePrev} className="gap-2">
          <ArrowLeftIcon className="h-4 w-4" /> Prev
        </Button>
        
        <Button 
          variant={currentCard.isLearned ? "default" : "secondary"} 
          size="lg"
          onClick={handleToggleLearned}
          className="gap-2 px-8"
        >
          <CheckCircle2 className={`h-5 w-5 ${currentCard.isLearned ? '' : 'opacity-50'}`} />
          {currentCard.isLearned ? 'Learned' : 'Mark Learned'}
        </Button>

        <Button variant="outline" size="lg" onClick={handleNext} className="gap-2">
          Next <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
