// One concrete coding exercise and two expected outcomes per lesson.
// Fields are objective | task | ordinary case | boundary case | hint.
const lines=`
Python values have types; convert external text before arithmetic|Parse two seat counts and return their sum|8 and 12 → 20|0 and 3 → 3|Use int() before adding
Branching chooses one path; loops visit each item|Count scores at or above 60|[59,60,80] → 2|[] → 0|The threshold is inclusive
Functions accept inputs and return reusable results|Implement eligible(score, cutoff=60)|eligible(60) → True|eligible(60,70) → False|Compare score with cutoff
Lists preserve order and tuples are immutable|Return the second city from a sequence|[Pune,Goa] → Goa|[Pune] → no second city|Check length before indexing
Sets remove repeats and dictionaries map keys to values|Count listings by city|[Pune,Goa,Pune] → Pune 2, Goa 1|[] → {}|Use a dictionary counter
Strings need normalization; files need explicit encoding|Count nonblank lines in a UTF-8 file|two names and one blank → 2|empty file → 0|Strip whitespace per line
Exceptions should protect a narrow failure point|Reject a listing with negative seats|3 → accepted|-1 → ValueError|Validate before saving
Modules group code and packages expose imports|Import a fee function from a separate module|100 at 20% → 80|50 at 0% → 50|Keep function and caller in separate files
Classes join data with behavior and enforce invariants|Create a Listing class with a seat setter|set 2 → 2|set -1 → ValueError|Validate changes as well as construction
Iterators produce values lazily; generators can stream files|Yield only open opportunities|[open,closed,open] → 2 yielded|[] → none|Use yield inside a loop
Async tasks cooperate during waits; cap concurrency|Fetch two simulated endpoints concurrently|two short waits → both results|one failure → reported error|Use asyncio.gather and handle exceptions
SQL queries filter records; parameters protect input|Select open internship titles in title order|B open, A open → A,B|all closed → none|Use a bound parameter and ORDER BY
Git staging selects the next snapshot|Stage only README in a practice repository|README and notes edited → README staged|no changes → clean|Inspect git status before committing
HTTP APIs exchange JSON; validate response shape|Fetch mock listings and extract valid seat counts|2 and 3 → 5|missing seats → validation error|Check the status and fields
Virtual environments isolate packages; combine the API and database project|Save validated API records into SQLite and test reload|two unique IDs → two rows|repeated ID → one row|Use a primary key and a transaction
Supervised learning uses labels; unsupervised learning discovers structure|Separate labels from features in a sample table|two labeled rows → X and y|missing label → reject row|Never put the label in X
NumPy arrays use shapes and broadcasting|Subtract each column mean from a two-row array|[[1,2],[3,4]] → [[-1,-1],[1,1]]|one row → zeros|Calculate means along axis 0
Pandas indexes and columns enable tabular operations|Select titles with at least two openings|A:1 B:3 → B|C:2 → C|Filter the openings column
Charts should label units and start count axes at zero|Count categories for a labeled bar chart|B,A,B → B 2 A 1|A → A 1|Group first; label axes
Missing and duplicate values require separate decisions|Keep first ID and count missing amounts|A:null A:5 B:0 → one missing|B:0 → zero missing|Zero is not missing
EDA checks ranges, distributions and suspicious values|Report median and maximum stipend|[3,1,100] → 3 and 100|[] → no summary|Sort for median; avoid a mean alone
Features must be computed without leaking held-out data|Join offers to one city rate per city|Pune:100 rate 2 → 50|unknown city → flag row|Validate join uniqueness
Test sets estimate performance on unseen examples|Detect overlap between train and test IDs|[1,2] and [2,3] → [2]|[1] and [3] → []|Use set intersection
Linear regression predicts a continuous value|Predict with slope 3 and intercept 2|x=4 → 14|x=0 → 2|Compute 3*x+2
Logistic regression maps a score to a binary decision|Apply threshold 0.6|[.1,.6,.9] → [0,1,1]|[.59] → [0]|Equality meets the cutoff
Decision trees split on feature thresholds|Route a score using cutoff 65|70 → accept|60 → review|Trace the branch condition
Random forests combine multiple trees|Average three positive-class probabilities|[.2,.7,.9] → .6|[0,0,0] → 0|Mean probabilities before thresholding
K-Nearest Neighbors relies on distance and scaling|Find nearest value to query 4|[1,5,9] → 5|[-2,3] at 0 → -2|Compare absolute differences
SVM margins separate classes; K-Means assigns nearest centers|Compute sign of 2x-y-1 and nearest center|point (3,2) → positive|point 1 centers 0,10 → 0|Treat classification and clustering separately
Cross-validation varies the held-out fold and checks overfitting|Report mean and range of fold scores|[.7,.8,.9] → .8 and .2|[1,1] → 1 and 0|Fit preprocessing inside each fold
Metrics and pipelines need a held-out final evaluation|Calculate precision and recall from TP FP FN|3,1,2 → .75 and .60|2,0,0 → 1 and 1|Precision=TP/(TP+FP); recall=TP/(TP+FN)
`.trim().split('\n')
export const exercises=lines.map(line=>line.split('|'))
