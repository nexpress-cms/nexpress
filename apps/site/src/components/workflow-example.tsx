import { FilePenLine, FileSearch, ListChecks } from "lucide-react";
import { copy } from "@/lib/copy";
import { type Locale } from "@/lib/locales";

const stages = [
  { id: "propose", icon: FileSearch },
  { id: "review", icon: FilePenLine },
  { id: "apply", icon: ListChecks },
] as const;

export function WorkflowExample({ locale }: { locale: Locale }) {
  const { example, workflowSteps } = copy[locale].home;

  return (
    <fieldset className="review-card">
      <legend className="sr-only">{example.label}</legend>
      {stages.map(({ id }) => (
        <input
          key={id}
          className="sr-only"
          id={`workflow-${id}`}
          type="radio"
          name="workflow-stage"
          defaultChecked={id === "review"}
        />
      ))}
      <div className="review-tabs">
        {stages.map(({ id, icon: Icon }, index) => (
          <label key={id} htmlFor={`workflow-${id}`}>
            <Icon aria-hidden="true" />
            {workflowSteps[index].title}
          </label>
        ))}
      </div>

      <div className="review-body">
        <p className="review-label">{example.label}</p>
        <h3>{example.title}</h3>

        <div className="review-panel" data-stage="propose">
          <p>{workflowSteps[0].body}</p>
          <dl className="proposal-request">
            <dt>{example.proposal}</dt>
            <dd>{example.afterText}</dd>
          </dl>
        </div>

        <div className="review-panel" data-stage="review">
          <p>{workflowSteps[1].body}</p>
          <dl className="diff" aria-label={example.field}>
            <div className="diff-before">
              <dt>{example.before}</dt>
              <dd>{example.beforeText}</dd>
            </div>
            <div className="diff-after">
              <dt>{example.after}</dt>
              <dd>{example.afterText}</dd>
            </div>
          </dl>
          <details className="search-preview">
            <summary>{example.preview}</summary>
            <div className="search-result">
              <code>{example.pagePath}</code>
              <p>{example.pageTitle}</p>
              <p>{example.afterText}</p>
            </div>
          </details>
        </div>

        <div className="review-panel" data-stage="apply">
          <p>{workflowSteps[2].body}</p>
          <dl className="approval-summary">
            <div>
              <dt>{example.approval}</dt>
              <dd>{example.state}</dd>
            </div>
          </dl>
        </div>
      </div>
    </fieldset>
  );
}
