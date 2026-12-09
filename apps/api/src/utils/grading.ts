export type ExamResult = {
    percentage: number;
    grade: string;
    result: "PASS" | "FAIL";
    isPassed: boolean;
};

export function roundPercentage(value: number): number {
    return Math.round(value * 100) / 100;
}

export function getGrade(percentage: number): string {
    if (percentage >= 90) {
        return "A+";
    }

    if (percentage >= 80) {
        return "A";
    }

    if (percentage >= 70) {
        return "B+";
    }

    if (percentage >= 60) {
        return "B";
    }

    if (percentage >= 50) {
        return "C";
    }

    if (percentage >= 40) {
        return "D";
    }

    return "F";
}

export function calculateExamResult(
    obtainedMarks: number,
    maxMarks: number,
    passingMarks: number
): ExamResult {
    if (
        !Number.isFinite(obtainedMarks) ||
        !Number.isFinite(maxMarks) ||
        !Number.isFinite(passingMarks)
    ) {
        throw new Error("Marks values must be finite numbers");
    }

    if (maxMarks <= 0) {
        throw new Error("Maximum marks must be greater than zero");
    }

    if (obtainedMarks < 0 || obtainedMarks > maxMarks) {
        throw new Error("Obtained marks must be between zero and the maximum marks");
    }

    if (passingMarks < 0 || passingMarks > maxMarks) {
        throw new Error("Passing marks must be between zero and the maximum marks");
    }

    const percentage = roundPercentage((obtainedMarks / maxMarks) * 100);
    const isPassed = obtainedMarks >= passingMarks;

    return {
        percentage,
        grade: getGrade(percentage),
        result: isPassed ? "PASS" : "FAIL",
        isPassed,
    };
}
