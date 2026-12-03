import { GoogleGenAI, Type } from '@google/genai';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function parseJsonSafe<T>(raw: string | undefined, fallbackMsg: string): T {
  if (!raw) {
    throw new Error(fallbackMsg);
  }
  try {
    return JSON.parse(raw.trim()) as T;
  } catch {
    throw new Error(fallbackMsg);
  }
}

export async function generateCareerDiscovery(input: {
  profile: Record<string, unknown>;
  unsureMode: boolean;
  explorationPrompt?: string;
}) {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Analyze this student profile and suggest personalized career pathways.
Unsure/Exploring mode: ${input.unsureMode}
Additional notes from student: ${input.explorationPrompt || 'None'}
Student Profile: ${JSON.stringify(input.profile)}`,
    config: {
      systemInstruction:
        'You are CareerOS AI, an expert career counselor for college students and fresh graduates. Be concrete, realistic, and tailored to the student profile. Do not claim guaranteed jobs.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING },
          recommendedPaths: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                fitReason: { type: Type.STRING },
                jobRoles: { type: Type.ARRAY, items: { type: Type.STRING } },
                responsibilities: { type: Type.ARRAY, items: { type: Type.STRING } },
                emergingOpportunities: { type: Type.ARRAY, items: { type: Type.STRING } },
                suitableIndustries: { type: Type.ARRAY, items: { type: Type.STRING } },
                higherEducationOptions: { type: Type.ARRAY, items: { type: Type.STRING } },
                requiredQualifications: { type: Type.STRING },
                relevantCertifications: { type: Type.ARRAY, items: { type: Type.STRING } },
                nextLearningSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
            },
          },
        },
      },
    },
  });

  return parseJsonSafe(response.text, 'Failed to parse career discovery recommendations.');
}

export async function generateCareerRoadmap(input: {
  targetRole: string;
  profile: Record<string, unknown>;
  timeline?: string;
}) {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Create a structured 4-stage career roadmap for the target role: "${input.targetRole}".
Desired timeline: ${input.timeline || '6 months'}
Student profile: ${JSON.stringify(input.profile)}`,
    config: {
      systemInstruction:
        'You are CareerOS AI. Generate an actionable 4-stage roadmap strictly using the stage names: "Beginner", "Intermediate", "Advanced", and "Job-Readiness". Include 2-3 concrete milestones per stage covering technical knowledge, soft skills, courses, certifications, practical projects, internships, and interview prep.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING },
          estimatedWeeks: { type: Type.INTEGER },
          weeklyHours: { type: Type.INTEGER },
          milestones: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                stage: { type: Type.STRING },
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                category: { type: Type.STRING },
                resourceTitle: { type: Type.STRING },
                estimatedHours: { type: Type.INTEGER },
              },
            },
          },
        },
      },
    },
  });

  return parseJsonSafe<{
    summary: string;
    estimatedWeeks: number;
    weeklyHours: number;
    milestones: Array<{
      stage: string;
      title: string;
      description: string;
      category: string;
      resourceTitle: string;
      estimatedHours: number;
    }>;
  }>(response.text, 'Failed to parse generated roadmap.');
}

export async function analyzeSkillGaps(input: {
  targetRole: string;
  currentSkills: Array<{ skill_name: string; category: string; proficiency: number }>;
  profile: Record<string, unknown>;
}) {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Compare the student's current skills and profile against requirements for "${input.targetRole}".
Current Skills: ${JSON.stringify(input.currentSkills)}
Student Profile: ${JSON.stringify(input.profile)}`,
    config: {
      systemInstruction:
        'You are CareerOS AI Skill Gap Analyzer. Provide realistic current vs target scores (0-100), identify missing technical skills, missing soft skills, knowledge gaps, certifications, practical experience gaps, and prioritized improvement steps.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          overview: { type: Type.STRING },
          missingTechnicalSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
          missingSoftSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
          knowledgeGaps: { type: Type.ARRAY, items: { type: Type.STRING } },
          requiredCertifications: { type: Type.ARRAY, items: { type: Type.STRING } },
          experienceGaps: { type: Type.ARRAY, items: { type: Type.STRING } },
          skillComparisons: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                skill: { type: Type.STRING },
                category: { type: Type.STRING },
                currentScore: { type: Type.INTEGER },
                targetScore: { type: Type.INTEGER },
                priority: { type: Type.STRING },
              },
            },
          },
          improvementPlan: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                priority: { type: Type.STRING },
                action: { type: Type.STRING },
                timeframe: { type: Type.STRING },
                recommendedResource: { type: Type.STRING },
              },
            },
          },
        },
      },
    },
  });

  return parseJsonSafe(response.text, 'Failed to parse skill gap analysis.');
}

export async function analyzeResumeATS(input: {
  resumeContent: unknown;
  rawText?: string;
  targetJobDescription?: string;
}) {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Evaluate this resume for ATS compatibility and clarity.
Target Job Description (optional): ${input.targetJobDescription || 'General early-career software/product/analytics role'}
Structured Resume JSON: ${JSON.stringify(input.resumeContent)}
Uploaded/Pasted Raw Resume Text (if any): ${input.rawText || 'None'}`,
    config: {
      systemInstruction:
        'You are an ATS and early-career resume reviewer. CRITICAL RULE: Never invent qualifications, degrees, companies, metrics, or skills the student does not actually have. Only suggest improvements based on honest reframing, formatting, missing standard sections, and authentic keyword alignment.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          atsScore: { type: Type.INTEGER },
          summary: { type: Type.STRING },
          strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
          missingInformation: { type: Type.ARRAY, items: { type: Type.STRING } },
          keywordRecommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
          improvementSuggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
          sectionCheck: {
            type: Type.OBJECT,
            properties: {
              contactInfo: { type: Type.BOOLEAN },
              summary: { type: Type.BOOLEAN },
              education: { type: Type.BOOLEAN },
              projectsOrExperience: { type: Type.BOOLEAN },
              skills: { type: Type.BOOLEAN },
            },
          },
        },
      },
    },
  });

  return parseJsonSafe<{ atsScore: number } & Record<string, unknown>>(
    response.text,
    'Failed to parse ATS resume analysis.'
  );
}

export async function generateMockInterviewQuestions(input: {
  role: string;
  interviewType: string;
  profile: Record<string, unknown>;
}) {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Generate 4 progressive mock interview questions for a ${input.interviewType} interview targeting "${input.role}".
Candidate Profile: ${JSON.stringify(input.profile)}`,
    config: {
      systemInstruction:
        'You are a structured technical and behavioral interviewer. Generate 4 clear, realistic questions appropriate for a college student or fresh graduate.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                question: { type: Type.STRING },
                focusArea: { type: Type.STRING },
                expectedKeyPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
            },
          },
        },
      },
    },
  });

  return parseJsonSafe<{
    questions: Array<{ question: string; focusArea: string; expectedKeyPoints: string[] }>;
  }>(response.text, 'Failed to generate mock interview questions.');
}

export async function evaluateMockInterviewAnswer(input: {
  role: string;
  interviewType: string;
  question: string;
  answer: string;
}) {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Evaluate this candidate's interview answer.
Role: ${input.role} (${input.interviewType})
Question: ${input.question}
Candidate Answer: ${input.answer}`,
    config: {
      systemInstruction:
        'You are an encouraging yet rigorous interview coach. Evaluate relevance, clarity, technical accuracy, and structure (e.g., STAR). Give a fair 0-100 score, specific strengths, weak areas, and an improved answer structure template.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          score: { type: Type.INTEGER },
          strengths: { type: Type.STRING },
          weakAreas: { type: Type.STRING },
          improvedStructure: { type: Type.STRING },
          constructiveFeedback: { type: Type.STRING },
        },
      },
    },
  });

  return parseJsonSafe<{
    score: number;
    strengths: string;
    weakAreas: string;
    improvedStructure: string;
    constructiveFeedback: string;
  }>(response.text, 'Failed to evaluate interview answer.');
}

export async function generateProjectIdeas(input: {
  interestArea: string;
  skillLevel: string;
  preferredTech: string;
  careerGoal: string;
}) {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Generate 3 tailored portfolio project ideas.
Area of Interest: ${input.interestArea}
Skill Level: ${input.skillLevel}
Preferred Technologies: ${input.preferredTech}
Career Goal: ${input.careerGoal}`,
    config: {
      systemInstruction:
        'You are CareerOS AI Project Architect. Generate practical, resume-worthy engineering or analytical projects scoped realistically for college students.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          projects: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                problemStatement: { type: Type.STRING },
                objectives: { type: Type.ARRAY, items: { type: Type.STRING } },
                requiredTechnologies: { type: Type.ARRAY, items: { type: Type.STRING } },
                features: { type: Type.ARRAY, items: { type: Type.STRING } },
                implementationRoadmap: { type: Type.ARRAY, items: { type: Type.STRING } },
                expectedOutcome: { type: Type.STRING },
                level: { type: Type.STRING },
              },
            },
          },
        },
      },
    },
  });

  return parseJsonSafe<{ projects: Array<Record<string, unknown>> }>(
    response.text,
    'Failed to generate project ideas.'
  );
}

export async function generateCareerConfusionAnalysis(input: {
  interests: string[];
  concerns: string;
  profile: Record<string, unknown>;
}) {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `A student feels torn between multiple career interests.
Selected Interests: ${input.interests.join(', ')}
Student Concerns: ${input.concerns}
Profile: ${JSON.stringify(input.profile)}`,
    config: {
      systemInstruction:
        'You are CareerOS AI Career Clarity Advisor. Identify overlapping skills across these interests, compare 3 viable career paths objectively (pros, limitations, required skills), and suggest 1-week low-risk beginner experiments.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          overlappingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
          claritySummary: { type: Type.STRING },
          pathComparisons: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                pathName: { type: Type.STRING },
                bestFor: { type: Type.STRING },
                advantages: { type: Type.ARRAY, items: { type: Type.STRING } },
                limitations: { type: Type.ARRAY, items: { type: Type.STRING } },
                requiredSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                beginnerExperiment: { type: Type.STRING },
              },
            },
          },
        },
      },
    },
  });

  return parseJsonSafe(response.text, 'Failed to generate career confusion comparison.');
}

export async function generateWhatIfSimulation(input: {
  scenario: string;
  profile: Record<string, unknown>;
  currentGoals: string;
}) {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Simulate a HYPOTHETICAL career scenario for this student: "${input.scenario}".
Current Goal: ${input.currentGoals}
Student Profile: ${JSON.stringify(input.profile)}`,
    config: {
      systemInstruction:
        'You are CareerOS AI What-If Simulator. Clearly frame every insight as a hypothetical scenario, never as a guaranteed hiring or salary outcome. Show how the scenario changes unlocked roles, new skill requirements, roadmap adjustments, and estimated ramp-up effort.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          disclaimer: { type: Type.STRING },
          scenarioTitle: { type: Type.STRING },
          impactSummary: { type: Type.STRING },
          unlockedRoles: { type: Type.ARRAY, items: { type: Type.STRING } },
          newSkillsRequired: { type: Type.ARRAY, items: { type: Type.STRING } },
          roadmapChanges: { type: Type.ARRAY, items: { type: Type.STRING } },
          estimatedRampWeeks: { type: Type.INTEGER },
          tradeoffs: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
      },
    },
  });

  return parseJsonSafe(response.text, 'Failed to run What-If simulation.');
}

export async function generateAcademicBridge(input: {
  department: string;
  subjects: string[];
  targetRole?: string;
}) {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Map these academic college subjects for a ${input.department} student to real industry roles and practical applications.
Subjects: ${input.subjects.join(', ')}
Target Role (optional): ${input.targetRole || 'Software / Data / Product Engineering'}`,
    config: {
      systemInstruction:
        'You are CareerOS AI Academic-to-Industry Mapper. Explain concretely how theoretical coursework translates to production engineering, interviews, and practical portfolio projects.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          overview: { type: Type.STRING },
          mappings: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                subject: { type: Type.STRING },
                industryRoles: { type: Type.ARRAY, items: { type: Type.STRING } },
                realWorldApplications: { type: Type.ARRAY, items: { type: Type.STRING } },
                interviewRelevance: { type: Type.STRING },
                practicalProjectIdea: { type: Type.STRING },
              },
            },
          },
        },
      },
    },
  });

  return parseJsonSafe(response.text, 'Failed to map academic subjects.');
}

export async function generateBackupCareerPlan(input: {
  originalGoal: string;
  reasonForPivot: string;
  profile: Record<string, unknown>;
}) {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Recommend alternative backup career paths for a student pivoting from "${input.originalGoal}".
Reason / Preferences: ${input.reasonForPivot}
Profile: ${JSON.stringify(input.profile)}`,
    config: {
      systemInstruction:
        'You are CareerOS AI Career Backup Planner. Emphasize transferable skills, existing academic qualifications, and realistic step-by-step transition plans.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          transferableStrengths: { type: Type.ARRAY, items: { type: Type.STRING } },
          backupOptions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                roleTitle: { type: Type.STRING },
                industry: { type: Type.STRING },
                whyItFits: { type: Type.STRING },
                bridgeSkillsNeeded: { type: Type.ARRAY, items: { type: Type.STRING } },
                transitionSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
                estimatedTransitionWeeks: { type: Type.INTEGER },
              },
            },
          },
        },
      },
    },
  });

  return parseJsonSafe(response.text, 'Failed to generate backup career plan.');
}

export async function generateIndustryTrends(input: { industry: string }) {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Provide a structured industry trend analysis for early-career talent entering "${input.industry}".`,
    config: {
      systemInstruction:
        'You are CareerOS AI Industry Insights Analyst. Clearly note that this is an AI-synthesized overview (not a live job ticker) and include clear context so students can distinguish broad structural trends from time-sensitive postings.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          industry: { type: Type.STRING },
          sourceAttribution: { type: Type.STRING },
          asOfContext: { type: Type.STRING },
          emergingTechnologies: { type: Type.ARRAY, items: { type: Type.STRING } },
          inDemandSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
          growingRoles: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                role: { type: Type.STRING },
                demandDriver: { type: Type.STRING },
                entryLevelPath: { type: Type.STRING },
              },
            },
          },
          relevantCertifications: { type: Type.ARRAY, items: { type: Type.STRING } },
          industryDevelopments: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
      },
    },
  });

  return parseJsonSafe(response.text, 'Failed to generate industry trends.');
}

export async function generateMentorSessionPrep(input: {
  mode: 'questions' | 'organize_notes';
  mentorName: string;
  mentorExpertise: string[];
  studentGoal: string;
  rawNotes?: string;
}) {
  const ai = getAiClient();
  if (input.mode === 'questions') {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Suggest 5 high-impact questions a student should ask mentor ${input.mentorName} (expertise: ${input.mentorExpertise.join(', ')}) given the student's goal: "${input.studentGoal}".`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            questions: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
        },
      },
    });
    return parseJsonSafe<{ questions: string[] }>(response.text, 'Failed to generate session questions.');
  } else {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Organize these raw mentorship session notes into a concise summary, concrete actionable goals, and suggested learning activities.
Mentor: ${input.mentorName}
Student Goal: ${input.studentGoal}
Raw Notes: ${input.rawNotes || ''}`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            actionItems: { type: Type.ARRAY, items: { type: Type.STRING } },
            learningActivities: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
        },
      },
    });
    return parseJsonSafe<{
      summary: string;
      actionItems: string[];
      learningActivities: string[];
    }>(response.text, 'Failed to organize session notes.');
  }
}

export async function generatePersonalizedDailyTasks(input: {
  profile: Record<string, unknown>;
  activeGoal: string;
}) {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Generate 4 concise, realistic daily career tasks (15-30 mins each) for a student aiming for "${input.activeGoal}".
Profile: ${JSON.stringify(input.profile)}`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          tasks: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                category: { type: Type.STRING },
              },
            },
          },
        },
      },
    },
  });

  return parseJsonSafe<{ tasks: Array<{ title: string; category: string }> }>(
    response.text,
    'Failed to generate daily tasks.'
  );
}

export async function runPersonalCareerChat(input: {
  message: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  studentContext: Record<string, unknown>;
}) {
  const ai = getAiClient();
  const historyTranscript = input.history
    .slice(-10)
    .map((m) => `${m.role === 'user' ? 'Student' : 'CareerOS Coach'}: ${m.content}`)
    .join('\n');

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Student Context (verified from database): ${JSON.stringify(input.studentContext)}

Recent Conversation:
${historyTranscript || 'None'}

Latest Student Question: ${input.message}`,
    config: {
      systemInstruction:
        'You are the CareerOS Personal Career Coach. Give warm, grounded, practical guidance tailored to the student context. Suggest concrete next actions (learning tasks, resume edits, project ideas, mentor questions, or roadmap steps). Never fabricate guaranteed hiring results or non-existent user credentials.',
    },
  });

  if (!response.text) {
    throw new Error('The AI career assistant returned an empty response.');
  }
  return response.text.trim();
}
