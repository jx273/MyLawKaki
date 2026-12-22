# MyLawKaki Mermaid Diagram Sources

The editable UML diagrams for Figures 4.2 and 4.8 use native class notation and activity partitions in draw.io. Mermaid represents the same decisions in flowchart form. The activity follows one recipient. An end node ends that walkthrough only.

These source blocks use the same chapter-based figure numbers and workflows as the formatted report. All diagrams use independent, continuous numbers within each chapter. The use case image uses UML actors and associations. The Mermaid version uses labelled actor nodes for compatibility.

## Figure 3.1 Agile Development Life Cycle

```mermaid
flowchart LR
    A["1. Requirement<br/>Gathering"] --> B["2. Design"]
    B --> C["3. Development"]
    C --> D["4. Testing"]
    D --> E["5. Prototype walkthrough"]
    E --> F["6. Review and<br/>Feedback"]
    F -->|"next iteration"| A
```

## Figure 3.2 Project Framework

```mermaid
---
config:
  theme: base
  flowchart:
    curve: step
    nodeSpacing: 26
    rankSpacing: 38
    htmlLabels: false
  themeVariables:
    fontFamily: "Times New Roman"
    fontSize: 19px
    primaryColor: "#ffffff"
    primaryTextColor: "#28253D"
    primaryBorderColor: "#28253D"
    lineColor: "#28253D"
    secondaryColor: "#FDF4FF"
    tertiaryColor: "#F0FDFA"
    edgeLabelBackground: "#ffffff"
---
flowchart TB
    IN["Inputs<br/>Project objectives, literature review,<br/>existing system comparison, supervisor feedback"]
    P1["Phase 1<br/>Requirement Gathering and Analysis"]
    P2["Phase 2<br/>System Design"]
    P3["Phase 3<br/>System Implementation"]
    P4["Phase 4<br/>System Testing and Evaluation"]
    P5["Phase 5<br/>Final Refinement and Documentation"]
    O1["Requirement specification"]
    O2["Use case, class, ERD, DFD,<br/>activity, architecture, wireframes"]
    O3["Web-based system with synthetic data"]
    O4["Test results and limitations"]
    O5["Revised system and FYP I report"]

    IN --> P1 --> P2 --> P3 --> P4 --> P5
    P1 --> O1
    P2 --> O2
    P3 --> O3
    P4 --> O4
    P5 --> O5
    P4 -.->|"defects and feedback"| P3
    P5 -.->|"supervisor review"| P1
```

## Figure 3.3 FYP I Gantt Chart

```mermaid
gantt
    title MyLawKaki FYP I Schedule
    todayMarker off
    dateFormat YYYY-MM-DD
    axisFormat %d %b
    section Phase 1 Requirements
    Project formulation, title and scope          :t11, 2026-10-05, 14d
    Background research and problem statements    :t12, 2026-10-12, 21d
    Literature review and system comparison       :t13, 2026-10-19, 28d
    Requirements analysis                         :t14, 2026-11-02, 14d
    section Phase 2 Design
    System design diagrams                        :t21, 2026-11-09, 28d
    Wireframes and system                   :t22, 2026-11-30, 21d
    section Prototype and report checks
    Scenario retest and document alignment    :t23, 2026-12-14, 3d
    Report writing and supervisor feedback :t31, 2026-10-12, 2026-12-23
    Submission                                    :milestone, m1, 2026-12-23, 0d
```

## Figure 4.1 MyLawKaki Use Case Diagram

```mermaid
---
config:
  theme: base
  flowchart:
    curve: step
    nodeSpacing: 26
    rankSpacing: 38
    htmlLabels: false
  themeVariables:
    fontFamily: "Times New Roman"
    fontSize: 19px
    primaryColor: "#ffffff"
    primaryTextColor: "#28253D"
    primaryBorderColor: "#28253D"
    lineColor: "#28253D"
    secondaryColor: "#FDF4FF"
    tertiaryColor: "#F0FDFA"
    edgeLabelBackground: "#ffffff"
---
flowchart TB
 subgraph People["Public and registered users"]
 direction LR
 G["Guest"]
 R["Registered user"]
 end
 subgraph System["MyLawKaki"]
 direction TB
 subgraph Info["Information and account"]
 direction LR
 U1(["UC-01 Account and Billing"])
 U2(["UC-02 Ask AI"])
 U3(["UC-03 Read and Follow Law Updates"])
 U5(["UC-05 Browse Verified Lawyers"])
 end
 subgraph Case["Cases and consultation"]
 direction LR
 U4(["UC-04 Prepare a Private Case"])
 U6(["UC-06 Screen a Case and Chat"])
 U7(["UC-07 Manage a Video Appointment"])
 U8(["UC-08 Give Private Feedback"])
 end
 subgraph Service["Lawyer and administrator operations"]
 direction LR
 U9(["UC-09 Manage Lawyer Profile and Verification"])
 U10(["UC-10 Set Lawyer Availability"])
 U11(["UC-11 Publish Law Updates"])
 U12(["UC-12 Manage Public Account Status"])
 U13(["UC-13 Review Sandbox Transactions"])
 end
 end
 L["Lawyer"]
 A["Administrator"]
 G --- U1 & U2 & U3 & U5
 R --- U1 & U2 & U3 & U4 & U5 & U6 & U7 & U8
 L --- U6 & U7 & U8 & U9 & U10
 A --- U9 & U11 & U12 & U13
```

## Figure 4.2 Core Classes of the MyLawKaki System

```mermaid
---
config:
  theme: base
  flowchart:
    curve: step
    nodeSpacing: 19
    rankSpacing: 30
    htmlLabels: false
  themeVariables:
    fontFamily: "Times New Roman"
    fontSize: 20px
    primaryColor: "#F6F3FE"
    primaryTextColor: "#24213A"
    primaryBorderColor: "#51466C"
    lineColor: "#51466C"
    secondaryColor: "#F2F9FD"
    tertiaryColor: "#F4F9F2"
    edgeLabelBackground: "#ffffff"
---
classDiagram
direction TB
class CaseBrief {
  +client : ClientInfo
  +employer : Employer
  +issue : Issue
}
class CaseFile {
  +id : String?
  +createdAt : Number
}
class CaseDoc {
  +id : String
  +name : String
  +kind : DocKind
  +enc : FileMetadata?
}
class LawyerRec {
  +id : String
  +name : String
  +status : LawyerStatus
  +fee : Number
  +slots : String[]
}
class Consult {
  +id : String
  +caseId : String?
  +lawyerId : String
  +status : Status?
  +note : String
  +anonymous : Boolean?
  +hideWorkDetails : Boolean?
  +at : Number?
  +fee : Number
  +serviceFee : Number
  +paidWith : FundingMode
  +slotHold : Hold?
}
class VideoMeta {
  +lawyerComfortable : Boolean?
  +flowAcceptedByLawyer : Boolean?
  +flowAcceptedByUser : Boolean?
  +proposedDelay : Number?
  +delayMinutes : Number?
  +startedAt : Number?
  +lawyerJoinedAt : Number?
}
class LawyerMsg {
  +id : String
  +from : Sender
  +text : String
  +at : Number
}
class ConsultPayment {
  +ref : String
  +amount : Number
  +status : PaymentStatus
  +receipt : String
}
class ConsultFeedback {
  +stars : Number
  +text : String
  +at : Number
}
class Appointments {
  <<utility>>
  +canBookScreening(c : Consult) : Boolean
  +isConfirmed(c : Consult) : Boolean
  +roomStartsAt(c : Consult) : Number?
  +canCancelBooking(c : Consult, now : Number) : Boolean
  +bothJoined(c : Consult) : Boolean
}
CaseFile "1" *-- "1" CaseBrief
CaseFile "0..*" -- "0..*" CaseDoc
CaseFile "0..1" -- "0..*" Consult
LawyerRec "1" -- "0..*" Consult
Consult "1" *-- "0..*" LawyerMsg
Consult "1" *-- "0..1" ConsultPayment
Consult "1" *-- "0..1" VideoMeta
Consult "1" *-- "0..1" ConsultFeedback
Appointments ..> Consult : uses
```

## Figure 4.3 Logical Data Model of the MyLawKaki System

```mermaid
---
config:
  theme: base
  flowchart:
    curve: step
    nodeSpacing: 19
    rankSpacing: 30
    htmlLabels: false
  themeVariables:
    fontFamily: "Times New Roman"
    fontSize: 20px
    primaryColor: "#F6F3FE"
    primaryTextColor: "#24213A"
    primaryBorderColor: "#51466C"
    lineColor: "#51466C"
    secondaryColor: "#F2F9FD"
    tertiaryColor: "#F4F9F2"
    edgeLabelBackground: "#ffffff"
---
erDiagram
direction TB
ACCOUNT {
    string email PK
    string role
}
LAWYER_PROFILE {
    string id PK
    string status
}
CASE_FILE {
    string id PK
    string owner_email FK
    object brief
}
CASE_DOCUMENT {
    string id PK
    string owner_email FK
    string file_id "optional encrypted blob key"
}
CASE_ITEM {
    string case_id PK, FK
    string document_id PK, FK
}
CONSULTATION {
    string id PK
    string case_id FK "screening flow"
    string lawyer_id FK
    string client_email FK
    string status
    number scheduled_at "optional"
    boolean video_offered "optional"
    number delay_proposed "optional"
    number delay_minutes "optional"
    number client_joined_at "optional"
    number lawyer_joined_at "optional"
}
LAWYER_MESSAGE {
    string id PK
    string consult_id FK
    string text
}
DOCUMENT_GRANT {
    string consult_id PK, FK
    string document_id PK, FK
}
CONSULT_PAYMENT {
    string ref PK
    string consult_id FK
    string status
}
PRIVATE_FEEDBACK {
    string consult_id PK, FK
    number stars
    string text
}
AI_CHAT {
    string id PK
    string owner_email FK
    array masked_messages
}
PLAN_STATE {
    string owner_email PK, FK
    string plan
    number credits
}
ACCOUNT ||--o{ CASE_FILE : owns
ACCOUNT ||--o{ AI_CHAT : saves
ACCOUNT ||--o{ CONSULTATION : requests
ACCOUNT ||--o| PLAN_STATE : holds
ACCOUNT ||--o{ CASE_DOCUMENT : owns
CASE_FILE ||--o{ CASE_ITEM : contains
CASE_DOCUMENT ||--o{ CASE_ITEM : appears_in
CASE_FILE o|--o{ CONSULTATION : links
LAWYER_PROFILE ||--o{ CONSULTATION : reviews
CONSULTATION ||--o{ LAWYER_MESSAGE : contains
CONSULTATION ||--o{ DOCUMENT_GRANT : permits
CASE_DOCUMENT ||--o{ DOCUMENT_GRANT : identifies
CONSULTATION ||--o| CONSULT_PAYMENT : retains
CONSULTATION ||--o| PRIVATE_FEEDBACK : receives
```

## Figure 4.4 Context Data Flow Diagram

```mermaid
---
config:
  theme: base
  flowchart:
    curve: step
    nodeSpacing: 19
    rankSpacing: 30
    htmlLabels: false
  themeVariables:
    fontFamily: "Times New Roman"
    fontSize: 20px
    primaryColor: "#F6F3FE"
    primaryTextColor: "#24213A"
    primaryBorderColor: "#51466C"
    lineColor: "#51466C"
    secondaryColor: "#F2F9FD"
    tertiaryColor: "#F4F9F2"
    edgeLabelBackground: "#ffffff"
---
flowchart TB
    G[Guest] -->|Question, directory search or update request| S(("0<br/>MyLawKaki<br/>system"))
    S -->|Prepared reply, profiles and public notices| G
    U[Registered user] -->|Account, question, files, summary, chat and payment| S
    S -->|Replies, offers, receipts, bookings and updates| U
    L[Lawyer] -->|Credentials, review, text, video offer and times| S
    S -->|Summary, messages, granted files, bookings and feedback| L
    A[Administrator] -->|Verification, account status and update actions| S
    S -->|Applications, account data, updates and sandbox receipts| A
```

## Figure 4.5 Level 1 Data Flow Diagram

```mermaid
---
config:
  theme: base
  flowchart:
    curve: step
    nodeSpacing: 19
    rankSpacing: 30
    htmlLabels: false
  themeVariables:
    fontFamily: "Times New Roman"
    fontSize: 20px
    primaryColor: "#F6F3FE"
    primaryTextColor: "#24213A"
    primaryBorderColor: "#51466C"
    lineColor: "#51466C"
    secondaryColor: "#F2F9FD"
    tertiaryColor: "#F4F9F2"
    edgeLabelBackground: "#ffffff"
---
flowchart LR
    subgraph R[External actors]
    G[Guest]
    U[Registered user]
    L[Lawyer]
    A[Administrator]
    end
    subgraph P[Browser processes]
    P1(("1.0<br/>Accounts and<br/>verification"))
    P2(("2.0<br/>Ask AI"))
    P3(("3.0<br/>Cases and<br/>document grants"))
    P4(("4.0<br/>Screening, chat<br/>and booking"))
    P5(("5.0<br/>Sandbox billing<br/>and plans"))
    P6(("6.0<br/>Law updates"))
    end
    subgraph D[Browser stores]
    D1[("D1 Accounts and profiles")]
    D2[("D2 Masked AI chats")]
    D3[("D3 Cases and file grants")]
    D4[("D4 Consultations")]
    D5[("D5 Plans and payments")]
    D6[("D6 Updates and notices")]
    D7[("D7 Encrypted originals")]
    end
    G <-->|Profile search and public results| P1
    U <-->|Account data and status| P1
    L <-->|Application and verification status| P1
    A <-->|Applications and account actions| P1
    G <-->|Question and prepared reply| P2
    U <-->|Question, reply and history| P2
    U <-->|Case, preview and grant choice| P3
    L <-->|Granted original or status| P3
    U <-->|Summary, chat and booking| P4
    L <-->|Review, messages, offers and schedule| P4
    U <-->|Payment choice and receipt| P5
    A <-->|Transaction query and receipts| P5
    G <-->|Public feed request and updates| P6
    U <-->|Topics and update notices| P6
    A <-->|Publish or withdraw| P6
    P1 <--> D1
    P2 <--> D2
    P3 <--> D3
    P3 <--> D7
    P4 <--> D4
    P5 <--> D5
    P6 <--> D6
    P3 -->|Reviewed summary| P4
    P4 -->|Booking state| P3
    P4 <-->|Funding or refund result| P5
```

## Figure 4.6 Level 2 Data Flow for PII Detection and Masking

```mermaid
---
config:
  theme: base
  flowchart:
    curve: step
    nodeSpacing: 19
    rankSpacing: 30
    htmlLabels: false
  themeVariables:
    fontFamily: "Times New Roman"
    fontSize: 20px
    primaryColor: "#F6F3FE"
    primaryTextColor: "#24213A"
    primaryBorderColor: "#51466C"
    lineColor: "#51466C"
    secondaryColor: "#F2F9FD"
    tertiaryColor: "#F4F9F2"
    edgeLabelBackground: "#ffffff"
---
flowchart TB
    U[Guest or user] -->|Question and account state| Q(("2.1<br/>Check question allowance"))
    Q -->|Limit notice| U
    Q -->|Eligible question| D(("2.2<br/>Detect identifier patterns"))
    D -->|Text and matches| M(("2.3<br/>Replace matches with tokens"))
    M -->|PII categories| U
    M -->|Masked question| R(("2.4<br/>Select reply"))
```

## Figure 4.7 Level 2 Data Flow for Prepared Replies

```mermaid
---
config:
  theme: base
  flowchart:
    curve: step
    nodeSpacing: 19
    rankSpacing: 30
    htmlLabels: false
  themeVariables:
    fontFamily: "Times New Roman"
    fontSize: 20px
    primaryColor: "#F6F3FE"
    primaryTextColor: "#24213A"
    primaryBorderColor: "#51466C"
    lineColor: "#51466C"
    secondaryColor: "#F2F9FD"
    tertiaryColor: "#F4F9F2"
    edgeLabelBackground: "#ffffff"
---
flowchart TB
    M(("2.3<br/>Replace matches with tokens")) -->|Masked question| R(("2.4<br/>Select reply"))
    U -->|Selected role and recent topic| R
    R -->|Example or fallback| O(("2.5<br/>Present reply and save history"))
    O -->|Reply and references| U[Guest or user]
    O -->|Masked history for signed-in users| D2[("D2 Masked AI chats")]
    D2 -->|Saved messages| O
```

## Figure 4.8 User Activity from Ask AI to Lawyer Consultation

```mermaid
---
config:
  theme: base
  flowchart:
    curve: step
    nodeSpacing: 19
    rankSpacing: 30
    htmlLabels: false
  themeVariables:
    fontFamily: "Times New Roman"
    fontSize: 20px
    primaryColor: "#F6F3FE"
    primaryTextColor: "#24213A"
    primaryBorderColor: "#51466C"
    lineColor: "#51466C"
    secondaryColor: "#F2F9FD"
    tertiaryColor: "#F4F9F2"
    edgeLabelBackground: "#ffffff"
---
flowchart TB
    S((Start)) --> M{Entry point?}
    M -->|Ask AI| Q{Question allowance?}
    Q -->|Yes| AI[Mask identifiers and display<br/>prepared reply or fallback]
    Q -->|Limit reached| H[Show allowance or plan options]
    AI --> N{Contact a lawyer?}
    H --> N
    M -->|Lawyers or My cases| C
    N -->|Yes| C[Sign in if needed and<br/>prepare or open a private case]
    N -->|No| E((End))
    C --> P[Choose up to three lawyers.<br/>Set privacy and preview each summary]
    P --> R{Lawyer reviews summary}
    R -->|Clarification| K[Client answers]
    K --> R
    R -->|Decline or client withdraws| F[Close this request.<br/>Other requests stay independent]
    R -->|Accept text| T[Open free chat. Client and lawyer<br/>exchange messages]
    T --> O{Lawyer offers video?}
    O -->|Text only| E
    O -->|Yes| B{Client chooses video?}
    B -->|No| E
    B -->|Yes| D[Select dated MYT slot. Confirm<br/>sandbox payment or plan credit]
    D --> X{Offer, hold, both schedules<br/>and funding valid?}
    X -->|No| W[No charge. Keep free chat]
    W --> E
    X -->|Yes| V[Review proposed delays and file grants.<br/>Join during the agreed window]
    V --> J{Appointment outcome}
    J -->|Cancel before start<br/>or refund if either entry is missing| Y[Refund or restore credit,<br/>revoke grant, retain free chat]
    J -->|Both joined and window ended| Z[Lawyer marks complete.<br/>Private feedback becomes available]
    Y --> E
    F --> E
    Z --> E
    classDef entry fill:#D9F2E2,stroke:#427159
    classDef decision fill:#FFF1D3,stroke:#92682E
    classDef exit fill:#F9E1E3,stroke:#9C5060
    class S entry
    class E exit
    class M,Q,N,R,O,B,X,J decision
```

## Figure 4.9 MyLawKaki System Architecture

```mermaid
---
config:
  theme: base
  flowchart:
    curve: step
    nodeSpacing: 19
    rankSpacing: 30
    htmlLabels: false
  themeVariables:
    fontFamily: "Times New Roman"
    fontSize: 20px
    primaryColor: "#F6F3FE"
    primaryTextColor: "#24213A"
    primaryBorderColor: "#51466C"
    lineColor: "#51466C"
    secondaryColor: "#F2F9FD"
    tertiaryColor: "#F4F9F2"
    edgeLabelBackground: "#ffffff"
---
flowchart TB
    subgraph VIEW[Responsive browser views]
    direction LR
    U[Guest and client<br/>Mobile and desktop]
    L[Lawyer · desktop first]
    A[Administrator · desktop first]
    end
    subgraph LOGIC[System logic in the browser]
    direction LR
    AI[Rule-based masking<br/>and prepared replies]
    CS[Cases, screening,<br/>chat and booking]
    SD[SandboxPay and<br/>simulated video room]
    UP[Accounts, updates<br/>and notifications]
    end
    subgraph DATA[Private browser storage]
    direction LR
    LS[("localStorage<br/>Private cases and masked questions<br/>Local mode also keeps bookings here")]
    IDB[("IndexedDB<br/>AES-GCM encrypted originals<br/>and browser-local key")]
    end
    U --> AI
    U --> CS
    L --> CS
    A --> UP
    U --> UP
    CS <--> SD
    AI <--> LS
    CS <--> LS
    SD <--> LS
    UP <--> LS
    CS <--> IDB
    classDef view fill:#EAF5FE,stroke:#4C738C
    classDef store fill:#EDF6EE,stroke:#547860
    class U,L,A view
    subgraph P[Paired mode only]
    API[Next.js server · role and booking checks] <--> DB[(SQLite · shared records and encrypted grants)]
    end
    CS <-->|HTTPS| API
    SD <--> API
    UP <--> API
    class LS,IDB,DB store
```
