export type BuildDirection<Id extends string = string> = {
  id: Id;
  name: string;
  reason: string;
  instruction: string;
  build: string;
  check: string;
};

export type BuildCase<Id extends string = string> = {
  title: string;
  project: string;
  projectName: string;
  author: string;
  message: string;
  compare: string;
  directions: [BuildDirection<Id>, BuildDirection<Id>, BuildDirection<Id>];
  theme: string;
  work: { surface: string; action: string }[];
  reviewer: string;
  checks: { surface: string; action: string }[];
};
