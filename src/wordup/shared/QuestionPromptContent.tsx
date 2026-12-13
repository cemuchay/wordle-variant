import React from "react";
import CodePromptRenderer from "./CodePromptRenderer";
import EnglishPromptRenderer from "./EnglishPromptRenderer";
import FormulaRenderer from "./FormulaRenderer";
import {
   isComputerScienceQuestion,
   isEnglishQuestion,
} from "./questionDisplay";

interface QuestionPromptContentProps {
   question: { type?: string; prompt: string; answer?: string };
   category?: string | null;
   revealAnswer?: string | null;
   compact?: boolean;
}

/**
 * Shared prompt dispatcher across BattleView (Live/Async), GameOverView (Live/Async),
 * and TopicDetailsView Saved Notebook.
 */
export const QuestionPromptContent: React.FC<QuestionPromptContentProps> = ({
   question,
   category,
   revealAnswer = null,
   compact = false,
}) => {
   if (isEnglishQuestion(question, category)) {
      return (
         <EnglishPromptRenderer
            prompt={question.prompt}
            revealAnswer={revealAnswer}
            compact={compact}
         />
      );
   }

   if (isComputerScienceQuestion(question, category)) {
      return <CodePromptRenderer prompt={question.prompt} compact={compact} />;
   }

   return (
      <FormulaRenderer
         text={question.prompt}
         category={category || undefined}
      />
   );
};

export default QuestionPromptContent;
