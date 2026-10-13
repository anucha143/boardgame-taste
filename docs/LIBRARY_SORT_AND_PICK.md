# Saved library sorting and game picker

Discover retains its six server-side sort options: relevance, rank, rating, name, year and complexity. Saved games now offer eleven options: recently saved, recently played, name ascending/descending, personal rating, BGG rating, logged play count, no logged plays first, shortest maximum play time, lightest complexity and newest release year.

Sorts apply to the complete currently loaded matching library before the 24-item display limit. Unknown numerical details sort last. Equal values use title and game ID for stable ordering. Play-related options explicitly use the user's logged plays, not a guess based on status badges. Status/search filtering continues to apply.

The optional game picker chooses from the current matching library, excluding Not interested entries. It includes results beyond the first visible page and avoids the immediately preceding choice when another candidate exists. It never changes statuses or play logs. There are no AI calls, new services or database changes.

Five focused tests cover unknown details, stable ties, actual play counts/recency, UI sort selection, filtered picks, immediate-repeat avoidance and an empty eligible pool. TypeScript and targeted ESLint also pass.
