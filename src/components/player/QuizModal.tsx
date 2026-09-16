import React, { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ArrowLeft, ArrowRight, CheckCircle2, HelpCircle } from "lucide-react";
import { toast } from "react-toastify";
import { useSubmitQuizMutation } from "@/hooks/queries/useDashboardQuery";

interface QuizOption {
  id?: number | string;
  label: string;
  isCorrect?: boolean;
}

interface QuizItem {
  id: string | number;
  title: string;
  description?: string;
  options: QuizOption[];
}

interface QuizModalProps {
  quizzes?: QuizItem[];
  quizId?: string | number;
  lessonId?: string | number;
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onComplete?: (score: number, passed: boolean) => void;
  showCard?: boolean;
  lessonTitle?: string;
}

export const QuizModal: React.FC<QuizModalProps> = ({
  quizzes = [],
  quizId,
  lessonId,
  isOpen,
  onOpenChange,
  onComplete,
  showCard = true,
  lessonTitle,
}) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number | string>>({});
  const [submitted, setSubmitted] = useState(false);
  const submitQuiz = useSubmitQuizMutation();

  const isModalOpen = isOpen !== undefined ? isOpen : internalOpen;
  const setModalOpen = (openVal: boolean) => {
    if (onOpenChange) {
      onOpenChange(openVal);
    } else {
      setInternalOpen(openVal);
    }
  };

  const totalQuizzes = quizzes.length;
  const currentQuiz = quizzes[quizIndex];

  const handleSelectOption = (optionId: number | string) => {
    if (submitted) return;
    setSelectedAnswers((prev) => ({
      ...prev,
      [quizIndex]: optionId,
    }));
  };

  const handleNext = () => {
    if (quizIndex < totalQuizzes - 1) {
      setQuizIndex((prev) => prev + 1);
    }
  };

  const handlePrev = () => {
    if (quizIndex > 0) {
      setQuizIndex((prev) => prev - 1);
    }
  };

  const handleSubmit = () => {
    if (totalQuizzes === 0) return;

    const answers: Record<string, string> = {};
    quizzes.forEach((q, idx) => {
      answers[String(q.id)] = String(selectedAnswers[idx] ?? "");
    });

    if (quizId) {
      submitQuiz.mutate(
        { quizId, lessonId, answers },
        {
          onSuccess: (result) => {
            setSubmitted(true);
            onComplete?.(result.score, result.passed);
          },
        }
      );
      return;
    }

    setSubmitted(true);
    let score = 0;
    quizzes.forEach((q, idx) => {
      const selectedId = selectedAnswers[idx];
      const correctOpt = q.options.find((o) => o.isCorrect);
      if (correctOpt && String(correctOpt.id) === String(selectedId)) {
        score += 1;
      }
    });
    const isPassed = totalQuizzes > 0 && score / totalQuizzes >= 0.5;
    toast.success(`Quiz Completed! You scored ${score} out of ${totalQuizzes}`);
    onComplete?.(score, isPassed);
  };

  return (
    <>
      {showCard && (
        <div className="w-full max-w-sm sm:max-w-[320px] bg-card border border-border rounded-xl overflow-hidden shadow-sm">
          <div className="flex h-24 sm:h-28 items-center justify-center bg-gradient-to-r from-sky-500 to-indigo-600 px-4 sm:px-6 text-center">
            <span className="text-sm sm:text-base font-semibold text-white line-clamp-2">
              {lessonTitle ? `${lessonTitle} Quiz` : "Lesson Quiz Set"}
            </span>
          </div>
          <div className="p-4 space-y-3">
            <div className="flex items-center justify-between text-sm font-medium">
              <span>Total Marks:</span>
              <Badge variant="success">{Math.max(totalQuizzes, 1) * 5} Pts</Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Mandatory MCQ: Test your understanding before moving forward. Pass mark is 50%.
            </p>
            <Button
              className="w-full gap-2 border-sky-500 text-sky-600 hover:text-sky-700 hover:bg-sky-50 dark:hover:bg-sky-950"
              variant="outline"
              disabled={totalQuizzes === 0}
              onClick={() => {
                setSubmitted(false);
                setSelectedAnswers({});
                setQuizIndex(0);
                setModalOpen(true);
              }}
            >
              <HelpCircle className="h-4 w-4" />
              Participate in Quiz
            </Button>
          </div>
        </div>
      )}

      <Dialog open={isModalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-[calc(100vw-32px)] sm:max-w-[550px] p-4 sm:p-6 rounded-2xl">
          <DialogHeader>
            <div className="flex items-center justify-between border-b pb-3 gap-2">
              <DialogTitle className="text-sm sm:text-base font-bold truncate">
                {lessonTitle || "Lesson MCQ Assessment"} (Q {quizIndex + 1}/{totalQuizzes || 1})
              </DialogTitle>
              <Badge variant="secondary" className="text-[10px] sm:text-xs shrink-0">Mandatory MCQ</Badge>
            </div>
          </DialogHeader>

          <div className="py-3 space-y-4">
            <h3 className="text-lg font-semibold text-foreground">
              {currentQuiz?.title}
            </h3>

            <div className="space-y-2.5">
              {currentQuiz?.options.map((option) => {
                const isSelected = selectedAnswers[quizIndex] === option.id;
                const isCorrect = option.isCorrect;

                let btnStyle = "border bg-card hover:bg-muted text-foreground";
                if (isSelected) {
                  btnStyle = "border-sky-500 bg-sky-50 dark:bg-sky-950 text-sky-700 dark:text-sky-300 font-medium";
                }
                if (submitted && typeof isCorrect === "boolean") {
                  if (isCorrect) {
                    btnStyle = "border-emerald-500 bg-emerald-50 dark:bg-emerald-950 text-emerald-700 font-bold";
                  } else if (isSelected && !isCorrect) {
                    btnStyle = "border-destructive bg-destructive/10 text-destructive";
                  }
                }

                return (
                  <button
                    key={option.id}
                    onClick={() => handleSelectOption(option.id)}
                    className={`w-full text-left p-3 rounded-lg flex items-center justify-between text-sm transition-colors ${btnStyle}`}
                  >
                    <span>{option.label}</span>
                    {isSelected && <CheckCircle2 className="h-4 w-4 shrink-0 text-sky-600" />}
                  </button>
                );
              })}
            </div>
          </div>

          <DialogFooter className="flex items-center justify-between sm:justify-between border-t pt-3">
            <Button
              variant="outline"
              size="sm"
              onClick={handlePrev}
              disabled={quizIndex === 0}
              className="gap-1"
            >
              <ArrowLeft className="h-4 w-4" />
              Previous
            </Button>

            {quizIndex === totalQuizzes - 1 ? (
              <Button
                size="sm"
                className="bg-emerald-600 hover:bg-emerald-700 gap-1"
                onClick={handleSubmit}
                disabled={submitted || submitQuiz.isPending || totalQuizzes === 0}
              >
                {submitQuiz.isPending ? "Submitting..." : "Submit Quiz"}
              </Button>
            ) : (
              <Button size="sm" onClick={handleNext} className="gap-1">
                Next
                <ArrowRight className="h-4 w-4" />
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default QuizModal;
