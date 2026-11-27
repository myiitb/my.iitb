window.MyIITB = window.MyIITB || {};
MyIITB.SEED = {
  "version": "1.0.0",
  "seedRevision": "2026-11-27.1",
  "updated": "2026-11-16",
  "description": "MyIITB Prototype V3 — single runtime seed. Boot into one shared store; roles are views of the same data. No Excel.",
  "storageKeys": {
    "root": "myiitb_v3_state",
    "viewProject": "myiitb_viewProject",
    "viewMou": "myiitb_viewMou",
    "viewIpr": "myiitb_viewIpr",
    "viewStaff": "myiitb_viewProfile"
  },
  "cast": {
    "pi": {
      "name": "Anirudha Joshi",
      "code": "A4J7O2",
      "dept": "Industrial Design Centre"
    },
    "coPi": {
      "name": "Wricha Mishra",
      "code": "P41039",
      "dept": "Industrial Design Centre"
    },
    "dealingStaff": [
      {
        "name": "Rekha Nair",
        "email": "rekha.nair@iitb.ac.in",
        "phone": "Ext. 0497"
      },
      {
        "name": "Suresh Patil",
        "email": "suresh.patil@iitb.ac.in",
        "phone": "Ext. 0224"
      }
    ],
    "dealingStaffSupervisor": {
      "name": "Shamala Waydande",
      "designation": "Junior Superintendent",
      "email": "shamala@ircc.iitb.ac.in"
    },
    "roles": [
      {
        "id": "pi",
        "label": "PI",
        "name": "Anirudha Joshi",
        "code": "A4J7O2",
        "dept": "Industrial Design Centre",
        "home": "landing-pi.html",
        "blurb": "Submit projects, track Head/Dean decisions, manage staff.",
        "landingTabs": [
          "Today",
          "Campus",
          "Employee",
          "Faculty"
        ],
        "landingDefaultTab": "Today",
        "welcomeName": "Anirudha",
        "delegates": [
          {
            "code": "30006290",
            "name": "Jake V Abraham",
            "scope": "hiring"
          }
        ],
        "landline": "022 2576 0431",
        "mobile": "+91 97313 X0431",
        "phonePlaceholder": true
      },
      {
        "id": "copi",
        "label": "Co-PI",
        "name": "Wricha Mishra",
        "code": "P41039",
        "dept": "Industrial Design Centre",
        "home": "landing-copi.html",
        "blurb": "New faculty — no projects yet; seed grant, first project, Co-PI invites.",
        "landingTabs": [
          "Today",
          "Campus",
          "Employee",
          "Faculty"
        ],
        "landingDefaultTab": "Today",
        "welcomeName": "Wricha",
        "seedGrant": {
          "joinedOn": "23 Aug 2026",
          "deadline": "23 Aug 2027",
          "validTill": "23 Aug 2027",
          "amount": "₹9,70,000",
          "placeholder": true
        },
        "landline": "022 2576 0235",
        "mobile": "+91 98724 X0235",
        "phonePlaceholder": true
      },
      {
        "id": "hod",
        "label": "Head of Department",
        "name": "Venkatesh Rajamanickam",
        "dept": "Industrial Design Centre",
        "home": "landing-hod.html",
        "blurb": "Departmental To Do — approve / clarify / reject proposals.",
        "landingTabs": [
          "Today",
          "Campus",
          "Employee",
          "Faculty",
          "Head"
        ],
        "landingDefaultTab": "Today",
        "welcomeName": "Venkat",
        "code": "P07611",
        "landline": "022 2576 0773",
        "mobile": "+91 98928 X0773",
        "phonePlaceholder": true
      },
      {
        "id": "dean",
        "label": "Dean (RnD)",
        "name": "Shrikrishna V. Kulkarni",
        "dept": "IRCC",
        "home": "landing-dean.html",
        "blurb": "Institutional approvals for projects, MOUs, and IPR.",
        "landingTabs": [
          "Today",
          "Campus",
          "Employee",
          "Faculty",
          "Dean"
        ],
        "landingDefaultTab": "Today",
        "welcomeName": "Shrikrishna",
        "code": "P24254",
        "landline": "022 2576 0547",
        "mobile": "+91 95311 X0547",
        "phonePlaceholder": true
      },
      {
        "id": "adean",
        "actsAs": "dean",
        "label": "Associate Dean (RnD)",
        "name": "Leena Vachhani",
        "dept": "IRCC",
        "home": "landing-adean.html",
        "blurb": "Shares the Dean R&D queue: projects, MOUs and IPR — whoever acts first decides.",
        "landingTabs": [
          "Today",
          "Campus",
          "Employee",
          "Faculty",
          "Dean"
        ],
        "landingDefaultTab": "Today",
        "welcomeName": "Leena",
        "code": "P53977",
        "landline": "022 2576 0902",
        "mobile": "+91 97308 X0902",
        "phonePlaceholder": true
      },
      {
        "id": "mou",
        "label": "MOU Team",
        "name": "Manisha Pulate",
        "dept": "IRCC",
        "home": "landing-mou.html",
        "blurb": "MOU queue and agreement processing.",
        "landingTabs": [
          "Today",
          "Campus",
          "Employee",
          "MOUs"
        ],
        "landingDefaultTab": "Today",
        "welcomeName": "Manisha",
        "landline": "022 2576 0635",
        "mobile": "+91 97223 X0744",
        "phonePlaceholder": true,
        "defaultMember": {
          "name": "Manisha Pankaj Pulate",
          "designation": "Technical Officer",
          "email": "manisha.pulate@iitb.ac.in",
          "ext": "0635"
        }
      },
      {
        "id": "ipr",
        "label": "IPR Team",
        "name": "Pallavi Agarwal",
        "dept": "IRCC",
        "home": "landing-ipr.html",
        "blurb": "IPR filings — disclosure through Dean approval.",
        "landingTabs": [
          "Today",
          "Campus",
          "Employee",
          "IPR"
        ],
        "landingDefaultTab": "Today",
        "welcomeName": "Pallavi",
        "landline": "022 2576 0192",
        "mobile": "+91 91953 X0271",
        "phonePlaceholder": true
      },
      {
        "id": "legal",
        "label": "Lawyers",
        "name": "Neha Desai",
        "dept": "Empanelled Counsel",
        "home": "landing-legal.html",
        "blurb": "Legal review for IPR filings and MOUs — stays in-system end to end.",
        "landingTabs": [
          "Today",
          "Campus",
          "Employee",
          "IPR",
          "MOUs"
        ],
        "landingDefaultTab": "Today",
        "welcomeName": "Neha",
        "landline": "022 2576 0601",
        "mobile": "+91 99821 X0601",
        "phonePlaceholder": true
      },
      {
        "id": "accounts-ircc",
        "label": "Accounts (IRCC)",
        "name": "Prakash Paradkar",
        "dept": "IRCC",
        "home": "landing-accounts-ircc.html",
        "blurb": "Institutional project accounts.",
        "landingTabs": [
          "Today",
          "Campus",
          "Employee",
          "Accounts"
        ],
        "landingDefaultTab": "Today",
        "welcomeName": "Prakash",
        "landline": "022 2576 0482",
        "mobile": "+91 93800 X0961",
        "phonePlaceholder": true
      },
      {
        "id": "accounts-dealing",
        "label": "Accounts (Dealing)",
        "name": "Rekha Nair",
        "dept": "Accounts",
        "home": "landing-accounts-dealing.html",
        "blurb": "Project-level dealing staff ledger.",
        "landingTabs": [
          "Today",
          "Campus",
          "Employee",
          "Accounts"
        ],
        "landingDefaultTab": "Today",
        "welcomeName": "Rekha",
        "landline": "022 2576 0497",
        "mobile": "+91 92497 X0497",
        "phonePlaceholder": true
      },
      {
        "id": "admin",
        "label": "Admin Team",
        "name": "Jyoti Kale",
        "dept": "IRCC",
        "home": "landing-admin.html",
        "blurb": "Staff records and admin workflows.",
        "landingTabs": [
          "Today",
          "Campus",
          "Employee",
          "Admin"
        ],
        "landingDefaultTab": "Today",
        "welcomeName": "Jyoti",
        "landline": "022 2576 0549",
        "mobile": "+91 92474 X0633",
        "phonePlaceholder": true
      },
      {
        "id": "staff",
        "label": "Project Staff",
        "name": "Jake V Abraham",
        "code": "30006290",
        "dept": "Industrial Design Centre",
        "home": "landing-staff.html",
        "blurb": "Attendance, profile, and personal requests.",
        "landingTabs": [
          "Today",
          "Campus",
          "Employee",
          "Staff"
        ],
        "landingDefaultTab": "Today",
        "welcomeName": "Jake",
        "delegateOf": {
          "code": "A4J7O2",
          "name": "Anirudha Joshi",
          "scope": "hiring"
        }
      },
      {
        "id": "candidate",
        "label": "Candidate",
        "name": "Priya Sharma",
        "dept": "External",
        "home": "landing-candidate.html",
        "blurb": "Job application form and status.",
        "landingTabs": [
          "Today",
          "Candidate"
        ],
        "landingDefaultTab": "Today",
        "welcomeName": "Priya"
      }
    ]
  },
  "statuses": {
    "projects": {
      "awaiting-copi": "Waiting for Co-PI approval",
      "copi-declined": "Co-PI declined",
      "withdrawn": "Withdrawn by PI",
      "active": "Active",
      "pending": "Waiting for Head's approval",
      "awaiting-dean": "Waiting for Dean's approval",
      "claim-funds": "Claim funds",
      "clarification": "Clarification requested",
      "returned-to-hod": "Dean asked for clarification",
      "rejected": "Rejected by Head",
      "draft": "Draft",
      "dean-accepted": "Accepted — waiting for MOU"
    },
    "mous": {
      "Initiated": "Initiated",
      "Active": "Active",
      "Rejected": "Rejected",
      "Dormant": "Dormant",
      "With MOU team": "With MOU team",
      "With client": "With client",
      "With PI": "With PI",
      "With Lawyers": "With Lawyers",
      "Awaiting signatures": "Awaiting signatures",
      "Partially signed": "Partially signed",
      "With co-PI": "With co-PI",
      "Abandoned": "Abandoned"
    },
    "ipr": {
      "Draft": "Draft",
      "Under IPR Review": "Under IPR Review",
      "Pending Dean Approval": "Pending Dean Approval",
      "Approved by Dean": "Approved by Dean",
      "Under Legal Review": "Under Legal Review",
      "Cleared by Legal": "Cleared by Legal",
      "Filed – Awaiting Examination": "Filed – Awaiting Examination",
      "Examiner Query Received": "Examiner Query Received",
      "Patent Active / Granted": "Patent Active / Granted",
      "Rejected by IPR": "Rejected by IPR",
      "Rejected by Dean": "Rejected by Dean",
      "Rejected by Legal": "Rejected by Legal",
      "Application Rejected (Patent Office)": "Application Rejected (Patent Office)"
    },
    "staff": {
      "Draft": "Draft",
      "Advertised": "Advertised",
      "Committee Report Received": "Committee Report Received",
      "Awaiting Verification": "Awaiting Verification",
      "Clarification Requested": "Clarification Requested",
      "Joined": "Joined — File Closed",
      "Active": "Active / Joined",
      "Rejected": "Rejected",
      "On Leave": "On Leave",
      "Pending": "Pending join",
      "Scrutiny": "Under scrutiny"
    }
  },
  "projects": [
    {
      "id": "seed-proj-sponsored-045",
      "code": "DRP/045/2026",
      "title": "Smart Campus Sensor Network",
      "typeLabel": "Sponsored",
      "status": "active",
      "statusLabel": "Active",
      "statusNote": "Ends Jul 2028 · 21 months left",
      "pi": "Anirudha Joshi",
      "piCode": "A4J7O2",
      "dept": "Industrial Design Centre",
      "agency": "DST",
      "clientName": "Department of Science & Technology",
      "clientType": "Government",
      "nationality": "Indian",
      "contactPerson": "Dr. S. Ramamurthy, Director",
      "contactPhone": "011-2345xxxx",
      "contactEmail": "contact@dst.gov.in",
      "agreementType": "Standard Terms & Conditions",
      "mouRequired": true,
      "mouStatus": "Yes — Active (MOU/2026/045)",
      "duration": "3 Years",
      "endDate": "24 Oct 2029",
      "ethics": "Not Required",
      "facilities": [],
      "instituteResources": {
        "additionalSpace": "nil",
        "computingResources": "Sensor gateway H/W + campus Wi‑Fi nodes",
        "equipmentFacilities": "IDC electronics bench — ongoing",
        "technicalStaff": "2"
      },
      "coPis": [],
      "coi": "No",
      "brief": "Deploying a distributed sensor network across campus to monitor energy usage, occupancy and environmental conditions in real time.",
      "total": "₹25,00,000",
      "balance": "₹16,50,000",
      "allotted": "₹25,00,000",
      "dealingStaff": "Rekha Nair",
      "dealingStaffEmail": "rekha.nair@iitb.ac.in",
      "commentLog": [
        {
          "by": "Anirudha Joshi",
          "role": "pi",
          "text": "Submitting for Head's review.",
          "at": "11 Aug 2026"
        },
        {
          "by": "Venkatesh Rajamanickam",
          "role": "hod",
          "text": "Please justify the overheads line before I can approve.",
          "at": "12 Aug 2026"
        },
        {
          "by": "Anirudha Joshi",
          "role": "pi",
          "text": "Overheads recalculated per IRCC norms, resubmitting.",
          "at": "13 Aug 2026"
        }
      ],
      "budgetLines": [
        {
          "label": "Equipment",
          "amount": "₹2,00,000"
        },
        {
          "label": "Non-Equipment",
          "amount": "₹3,00,000"
        },
        {
          "label": "Salary Component",
          "amount": "₹15,00,000"
        },
        {
          "label": "Overheads @ 20%",
          "amount": "₹2,80,000",
          "note": "GST not applicable — Government client."
        },
        {
          "label": "Total",
          "amount": "₹22,80,000"
        }
      ],
      "staff": "Rohan Shah",
      "submittedAt": "11 Aug 2026",
      "viewers": [
        "PI",
        "Co-PI"
      ],
      "coPiInvites": [],
      "salaryCommittedPerMonth": 132000,
      "salaryHeadRemaining": 1400000,
      "hiringNorms": "2024",
      "hiringAllowances": [
        "hra",
        "da"
      ],
      "dealingStaffPhone": "Ext. 0497",
      "invoice": {
        "fictional": true,
        "no": "INV/2026/0388",
        "amount": "₹12,50,000",
        "part": "Instalment 1 of 2",
        "sentOn": "6 Oct 2026",
        "paidOn": "22 Oct 2026"
      }
    },
    {
      "id": "seed-proj-sponsored-301",
      "code": "DRP/301/2024",
      "title": "Tactile Interfaces for Visually Impaired Users",
      "typeLabel": "Sponsored",
      "status": "active",
      "statusLabel": "Active",
      "statusNote": "Ends Mar 2027 · 5 months left",
      "pi": "Anirudha Joshi",
      "piCode": "A4J7O2",
      "dept": "Industrial Design Centre",
      "agency": "DBT",
      "clientName": "Department of Biotechnology",
      "clientType": "Government",
      "nationality": "Indian",
      "contactPerson": "Dr. Neha Sharma, Programme Officer",
      "contactPhone": "011-2436xxxx",
      "contactEmail": "neha.sharma@dbt.nic.in",
      "agreementType": "Standard Terms & Conditions",
      "mouRequired": false,
      "mouStatus": "Not required",
      "duration": "3 Years",
      "endDate": "11 Apr 2027",
      "ethics": "Not Required",
      "facilities": [],
      "instituteResources": {
        "additionalSpace": "nil",
        "computingResources": "nil",
        "equipmentFacilities": "Tactile prototyping lab — ~60 hrs",
        "technicalStaff": "1"
      },
      "coPis": [],
      "coi": "No",
      "brief": "Developing and evaluating tactile interface prototypes that help visually impaired users navigate digital and physical environments.",
      "total": "₹18,00,000",
      "balance": "₹2,10,000",
      "allotted": "₹18,00,000",
      "dealingStaff": "Rekha Nair",
      "dealingStaffEmail": "rekha.nair@iitb.ac.in",
      "budgetLines": [
        {
          "label": "Equipment",
          "amount": "₹5,00,000"
        },
        {
          "label": "Non-Equipment",
          "amount": "₹6,00,000"
        },
        {
          "label": "Salary Component",
          "amount": "₹4,50,000"
        },
        {
          "label": "Overheads @ 20%",
          "amount": "₹2,10,000",
          "note": "GST not applicable — Government client."
        },
        {
          "label": "Total",
          "amount": "₹17,60,000"
        }
      ],
      "staff": "Meera Iyer",
      "submittedAt": "19 May 2024",
      "viewers": [
        "PI",
        "Co-PI"
      ],
      "coPiInvites": [],
      "commentLog": [
        {
          "by": "Anirudha Joshi",
          "role": "pi",
          "text": "Submitting for Head review.",
          "at": "14 Apr 2024"
        },
        {
          "by": "Venkatesh Rajamanickam",
          "role": "hod",
          "text": "Approved — forwarded to Dean.",
          "at": "16 Apr 2024"
        },
        {
          "by": "Shrikrishna V. Kulkarni",
          "role": "dean",
          "text": "Approved, dealing staff assigned.",
          "at": "20 Apr 2024"
        }
      ],
      "salaryCommittedPerMonth": 104000,
      "salaryHeadRemaining": 260000,
      "hiringNorms": "2020",
      "hiringAllowances": [
        "hra",
        "da"
      ],
      "dealingStaffPhone": "Ext. 0497",
      "invoice": {
        "fictional": true,
        "no": "INV/2026/0251",
        "amount": "₹6,00,000",
        "part": "Instalment 3 of 3",
        "sentOn": "14 Aug 2026",
        "paidOn": "2 Sep 2026"
      }
    },
    {
      "id": "seed-proj-consultancy-077",
      "code": "DRC/077/2026",
      "title": "Accessible Wayfinding for Metro Stations",
      "typeLabel": "Consultancy",
      "status": "active",
      "statusLabel": "Active",
      "statusNote": "Ends Nov 2026 · 1 month left",
      "pi": "Anirudha Joshi",
      "piCode": "A4J7O2",
      "dept": "Industrial Design Centre",
      "agency": "Larsen & Toubro",
      "clientName": "Larsen & Toubro",
      "clientType": "Indian Industry",
      "nationality": "Indian",
      "contactPerson": "Priya Menon, Project Manager",
      "contactPhone": "022-6666xxxx",
      "contactEmail": "priya.menon@larsentoubro.com",
      "agreementType": "Specific Agreement",
      "mouRequired": false,
      "mouStatus": "Not required",
      "duration": "1 Year",
      "endDate": "9 Dec 2026",
      "ethics": "Not Required",
      "facilities": [],
      "instituteResources": {
        "additionalSpace": "nil",
        "computingResources": "nil",
        "equipmentFacilities": "Shared IDC prototyping lab — ~40 hrs",
        "technicalStaff": "1"
      },
      "coPis": [],
      "coi": "No",
      "brief": "Designing and validating tactile / visual wayfinding systems for metro stations to improve accessibility for visually impaired commuters.",
      "total": "₹2,09,568",
      "balance": "₹45,000",
      "allotted": "₹2,09,568",
      "dealingStaff": "Rekha Nair",
      "dealingStaffEmail": "rekha.nair@iitb.ac.in",
      "budgetLines": [
        {
          "label": "Fees",
          "amount": "₹1,20,000",
          "note": "Includes: Consultant Fee (CF), CPTS, Licensing Fee (LF) — 30% institutional share"
        },
        {
          "label": "Project staff & allowances",
          "amount": "₹13,000",
          "note": "Includes: Project Staff Salaries (PSS) + HRA / OCA"
        },
        {
          "label": "Operational & external services",
          "amount": "₹35,000",
          "note": "Includes: External Services (ES < 40% of total) + Operational Expenses (OE)"
        },
        {
          "label": "Overheads (20% of PSS, ES, OE)",
          "amount": "₹9,600"
        },
        {
          "label": "Net Project Cost",
          "amount": "₹1,77,600"
        },
        {
          "label": "GST 18%",
          "amount": "₹31,968"
        },
        {
          "label": "Total Project Cost",
          "amount": "₹2,09,568"
        }
      ],
      "staff": "Meera Iyer",
      "submittedAt": "23 Mar 2026",
      "viewers": [
        "PI",
        "Co-PI"
      ],
      "coPiInvites": [],
      "commentLog": [
        {
          "by": "Anirudha Joshi",
          "role": "pi",
          "text": "Submitting consultancy request for Head review.",
          "at": "11 May 2026"
        },
        {
          "by": "Venkatesh Rajamanickam",
          "role": "hod",
          "text": "Approved — forwarded to Dean.",
          "at": "13 May 2026"
        },
        {
          "by": "Shrikrishna V. Kulkarni",
          "role": "dean",
          "text": "Approved, dealing staff assigned.",
          "at": "16 May 2026"
        }
      ],
      "salaryCommittedPerMonth": 66000,
      "salaryHeadRemaining": 130000,
      "hiringNorms": "2024",
      "hiringAllowances": [
        "hra"
      ],
      "dealingStaffPhone": "Ext. 0497",
      "invoice": {
        "fictional": true,
        "no": "INV/2026/0447",
        "amount": "₹2,09,568",
        "part": "Full amount",
        "sentOn": "30 Oct 2026"
      }
    },
    {
      "id": "seed-proj-consultancy-198",
      "code": "DRC/198/2026",
      "title": "Ergonomic Redesign — Mahindra Assembly Line",
      "typeLabel": "Consultancy",
      "status": "active",
      "statusLabel": "Active",
      "statusNote": "Ends Feb 2027 · 4 months left",
      "pi": "Anirudha Joshi",
      "piCode": "A4J7O2",
      "dept": "Industrial Design Centre",
      "agency": "Mahindra & Mahindra",
      "clientName": "Mahindra & Mahindra",
      "clientType": "Indian Industry",
      "nationality": "Indian",
      "contactPerson": "Rajesh Kulkarni, Plant Head",
      "contactPhone": "020-6789xxxx",
      "contactEmail": "rajesh.kulkarni@mahindra.com",
      "agreementType": "Master Agreement",
      "mouRequired": true,
      "mouStatus": "Yes — Active (MOU/2024/018)",
      "duration": "10 Months",
      "endDate": "23 Feb 2027",
      "ethics": "Not Required",
      "facilities": [],
      "instituteResources": {
        "additionalSpace": "nil",
        "computingResources": "CAD / ergonomics simulation workstation — listed in OE",
        "equipmentFacilities": "Plant floor measurement kit — 3 weeks on site",
        "technicalStaff": "2"
      },
      "coPis": [],
      "coi": "No",
      "brief": "Workstation and line-layout ergonomic redesign for a vehicle assembly plant to reduce musculoskeletal strain and improve throughput.",
      "total": "₹4,19,136",
      "balance": "₹1,20,000",
      "allotted": "₹4,19,136",
      "dealingStaff": "Suresh Patil",
      "dealingStaffEmail": "suresh.patil@iitb.ac.in",
      "budgetLines": [
        {
          "label": "Fees",
          "amount": "₹2,40,000",
          "note": "Includes: Consultant Fee (CF), CPTS, Licensing Fee (LF) — 30% institutional share"
        },
        {
          "label": "Project staff & allowances",
          "amount": "₹40,000",
          "note": "Includes: Project Staff Salaries (PSS) + HRA / OCA"
        },
        {
          "label": "Operational & external services",
          "amount": "₹56,000",
          "note": "Includes: External Services (ES < 40% of total) + Operational Expenses (OE)"
        },
        {
          "label": "Overheads (20% of PSS, ES, OE)",
          "amount": "₹19,200"
        },
        {
          "label": "Net Project Cost",
          "amount": "₹3,55,200"
        },
        {
          "label": "GST 18%",
          "amount": "₹63,936"
        },
        {
          "label": "Total Project Cost",
          "amount": "₹4,19,136"
        }
      ],
      "staff": "Priya Nair",
      "submittedAt": "1 May 2026",
      "viewers": [
        "PI",
        "Co-PI"
      ],
      "coPiInvites": [],
      "commentLog": [
        {
          "by": "Anirudha Joshi",
          "role": "pi",
          "text": "Submitting consultancy request for Head review.",
          "at": "21 Jun 2026"
        },
        {
          "by": "Venkatesh Rajamanickam",
          "role": "hod",
          "text": "Approved — forwarded to Dean.",
          "at": "23 Jun 2026"
        },
        {
          "by": "Shrikrishna V. Kulkarni",
          "role": "dean",
          "text": "Approved, dealing staff assigned.",
          "at": "26 Jun 2026"
        }
      ],
      "salaryCommittedPerMonth": 97000,
      "salaryHeadRemaining": 520000,
      "hiringNorms": "2024",
      "hiringAllowances": [
        "hra"
      ],
      "dealingStaffPhone": "Ext. 0224",
      "invoice": {
        "fictional": true,
        "no": "INV/2026/0402",
        "amount": "₹4,19,136",
        "part": "Full amount",
        "sentOn": "14 Oct 2026"
      }
    },
    {
      "id": "seed-proj-sponsored-118",
      "code": "DRP/118/2026",
      "title": "Tactile Maps for Visually Impaired Museum Visitors",
      "typeLabel": "Sponsored",
      "status": "awaiting-copi",
      "pendingWith": "copi",
      "statusLabel": "Waiting for Co-PI approval",
      "statusNote": "Waiting for co-PIs to accept",
      "pi": "Anirudha Joshi",
      "piCode": "A4J7O2",
      "dept": "Industrial Design Centre",
      "agency": "Department of Science and Technology",
      "clientName": "Department of Science and Technology",
      "clientType": "Government",
      "nationality": "Indian",
      "contactPerson": "Dr. Meera Nair, Scientist E",
      "contactPhone": "011-2659xxxx",
      "contactEmail": "meera.nair@dst.gov.in",
      "agreementType": "Standard Terms & Conditions",
      "mouRequired": false,
      "mouStatus": "Not required",
      "duration": "2 Years",
      "endDate": "—",
      "ethics": "Not Required",
      "facilities": [],
      "instituteResources": {
        "additionalSpace": "nil",
        "computingResources": "nil",
        "equipmentFacilities": "IDC signage prototyping bay — ongoing",
        "technicalStaff": "1"
      },
      "coPis": [],
      "coi": "No",
      "brief": "Designing and testing tactile maps and audio guides that let visually impaired visitors find their way through museum galleries on their own.",
      "total": "₹12,00,000",
      "balance": "₹0",
      "allotted": "₹0",
      "dealingStaff": "—",
      "dealingStaffEmail": "",
      "commentLog": [
        {
          "by": "Anirudha Joshi",
          "role": "pi",
          "text": "Submitted. Avinash, please accept the co-PI invite so it can go to the Head.",
          "at": "8 Nov 2026"
        }
      ],
      "budgetLines": [
        {
          "label": "Equipment",
          "amount": "₹3,00,000"
        },
        {
          "label": "Salary",
          "amount": "₹5,00,000"
        },
        {
          "label": "All other heads",
          "amount": "₹2,00,000"
        },
        {
          "label": "Overheads @ 20%",
          "amount": "₹2,00,000",
          "note": "GST not applicable — Government client."
        },
        {
          "label": "Total",
          "amount": "₹12,00,000"
        }
      ],
      "staff": "",
      "submittedAt": "8 Nov 2026",
      "viewers": [
        "PI"
      ],
      "coPiInvites": [
        {
          "code": "P34590",
          "name": "Avinash Shende",
          "dept": "Industrial Design Centre",
          "share": 30,
          "status": "invited"
        }
      ],
      "dealingStaffPhone": "",
      "hasCoPi": "Yes",
      "rdfShares": [
        {
          "name": "Anirudha Joshi",
          "code": "A4J7O2",
          "role": "PI",
          "dept": "Industrial Design Centre",
          "share": 70
        },
        {
          "name": "Avinash Shende",
          "code": "P34590",
          "role": "Co-PI",
          "dept": "Industrial Design Centre",
          "share": 30
        }
      ],
      "withSince": "8 Nov 2026"
    },
    {
      "id": "seed-dean-402",
      "code": "DRP/402/2026",
      "title": "Graph Learning for Fair Credit Scoring",
      "typeLabel": "Sponsored",
      "status": "awaiting-dean",
      "statusLabel": "Waiting for Dean's approval",
      "statusNote": "",
      "pi": "Abir De",
      "piCode": "P92754",
      "dept": "Computer Science and Engineering",
      "agency": "ANRF",
      "clientName": "Anusandhan National Research Foundation",
      "clientType": "Government",
      "nationality": "Indian",
      "contactPerson": "—",
      "contactPhone": "—",
      "contactEmail": "—",
      "agreementType": "Standard Terms & Conditions",
      "mouRequired": false,
      "mouStatus": "Not required",
      "duration": "3 Years",
      "endDate": "31 Dec 2029",
      "ethics": "Not Required",
      "facilities": [],
      "instituteResources": {
        "additionalSpace": "nil",
        "computingResources": "nil",
        "equipmentFacilities": "nil",
        "technicalStaff": "nil"
      },
      "coPis": [],
      "coi": "No",
      "brief": "Building graph-learning models that score credit fairly across groups, with audit tools for lenders.",
      "total": "₹48,00,000",
      "balance": "—",
      "allotted": "—",
      "dealingStaff": "",
      "dealingStaffEmail": "",
      "dealingStaffPhone": "",
      "staff": "",
      "submittedAt": "2 Nov 2026",
      "viewers": [
        "PI",
        "Co-PI"
      ],
      "coPiInvites": [],
      "budgetLines": [
        {
          "label": "Equipment",
          "amount": "₹12,00,000"
        },
        {
          "label": "Non-Equipment",
          "amount": "₹14,00,000"
        },
        {
          "label": "Salary Component",
          "amount": "₹14,00,000"
        },
        {
          "label": "Overheads @ 20%",
          "amount": "₹8,00,000"
        },
        {
          "label": "Total",
          "amount": "₹48,00,000"
        }
      ],
      "commentLog": [],
      "fictionalSeed": true,
      "pendingWith": "dean",
      "withSince": "8 Nov 2026"
    },
    {
      "id": "seed-dean-377",
      "code": "DRP/377/2026",
      "title": "5G Testbed for Rural Broadband",
      "typeLabel": "Sponsored",
      "status": "active",
      "statusLabel": "Active",
      "statusNote": "Ends Mar 2029",
      "pi": "Abhay Karandikar",
      "piCode": "P19949",
      "dept": "Electrical Engineering",
      "agency": "DST",
      "clientName": "Department of Science & Technology",
      "clientType": "Government",
      "nationality": "Indian",
      "contactPerson": "—",
      "contactPhone": "—",
      "contactEmail": "—",
      "agreementType": "Specific agreement",
      "mouRequired": true,
      "mouStatus": "Yes — Active (MOU/2026/377)",
      "duration": "3 Years",
      "endDate": "31 Mar 2029",
      "ethics": "Not Required",
      "facilities": [],
      "instituteResources": {
        "additionalSpace": "nil",
        "computingResources": "nil",
        "equipmentFacilities": "nil",
        "technicalStaff": "nil"
      },
      "coPis": [],
      "coi": "No",
      "brief": "Field testbed for low-cost 5G broadband in villages around Palghar.",
      "total": "₹96,00,000",
      "balance": "₹61,00,000",
      "allotted": "₹96,00,000",
      "dealingStaff": "Rekha Nair",
      "dealingStaffEmail": "rekha.nair@iitb.ac.in",
      "dealingStaffPhone": "Ext. 0497",
      "staff": "",
      "submittedAt": "12 Mar 2026",
      "viewers": [
        "PI",
        "Co-PI"
      ],
      "coPiInvites": [],
      "budgetLines": [
        {
          "label": "Equipment",
          "amount": "₹24,00,000"
        },
        {
          "label": "Non-Equipment",
          "amount": "₹28,00,000"
        },
        {
          "label": "Salary Component",
          "amount": "₹28,00,000"
        },
        {
          "label": "Overheads @ 20%",
          "amount": "₹16,00,000"
        },
        {
          "label": "Total",
          "amount": "₹96,00,000"
        }
      ],
      "commentLog": [],
      "fictionalSeed": true,
      "invoice": {
        "fictional": true,
        "notSent": true
      }
    },
    {
      "id": "seed-dean-388",
      "code": "DRP/388/2026",
      "title": "Additive Manufacturing of Turbine Blades",
      "typeLabel": "Sponsored",
      "status": "claim-funds",
      "statusLabel": "Claim funds",
      "statusNote": "",
      "pi": "Abhijeet Kumar",
      "piCode": "P06911",
      "dept": "Mechanical Engineering",
      "agency": "ANRF",
      "clientName": "Anusandhan National Research Foundation",
      "clientType": "Government",
      "nationality": "Indian",
      "contactPerson": "—",
      "contactPhone": "—",
      "contactEmail": "—",
      "agreementType": "Standard Terms & Conditions",
      "mouRequired": false,
      "mouStatus": "Not required",
      "duration": "2 Years",
      "endDate": "30 Nov 2028",
      "ethics": "Not Required",
      "facilities": [],
      "instituteResources": {
        "additionalSpace": "nil",
        "computingResources": "nil",
        "equipmentFacilities": "nil",
        "technicalStaff": "nil"
      },
      "coPis": [],
      "coi": "No",
      "brief": "Printing and testing nickel-alloy turbine blades for small gas turbines.",
      "total": "₹36,00,000",
      "balance": "—",
      "allotted": "—",
      "dealingStaff": "Rekha Nair",
      "dealingStaffEmail": "rekha.nair@iitb.ac.in",
      "dealingStaffPhone": "Ext. 0497",
      "staff": "",
      "submittedAt": "30 Oct 2026",
      "viewers": [
        "PI",
        "Co-PI"
      ],
      "coPiInvites": [],
      "budgetLines": [
        {
          "label": "Equipment",
          "amount": "₹9,00,000"
        },
        {
          "label": "Non-Equipment",
          "amount": "₹10,50,000"
        },
        {
          "label": "Salary Component",
          "amount": "₹10,50,000"
        },
        {
          "label": "Overheads @ 20%",
          "amount": "₹6,00,000"
        },
        {
          "label": "Total",
          "amount": "₹36,00,000"
        }
      ],
      "commentLog": [],
      "fictionalSeed": true
    },
    {
      "id": "seed-dean-391",
      "code": "DRP/391/2026",
      "title": "Low-Carbon Catalysts for Green Ammonia",
      "typeLabel": "Sponsored",
      "status": "dean-accepted",
      "statusLabel": "Accepted — waiting for MOU",
      "statusNote": "",
      "pi": "Abhijit Chatterjee",
      "piCode": "P74888",
      "dept": "Chemical Engineering",
      "agency": "CSIR",
      "clientName": "Council of Scientific & Industrial Research",
      "clientType": "Government",
      "nationality": "Indian",
      "contactPerson": "—",
      "contactPhone": "—",
      "contactEmail": "—",
      "agreementType": "Specific agreement",
      "mouRequired": true,
      "mouStatus": "In progress (MOU/2026/391)",
      "duration": "3 Years",
      "endDate": "30 Sep 2029",
      "ethics": "Not Required",
      "facilities": [],
      "instituteResources": {
        "additionalSpace": "nil",
        "computingResources": "nil",
        "equipmentFacilities": "nil",
        "technicalStaff": "nil"
      },
      "coPis": [],
      "coi": "No",
      "brief": "New catalysts that cut the energy needed to make ammonia, tested with CSIR-NCL.",
      "total": "₹54,00,000",
      "balance": "—",
      "allotted": "—",
      "dealingStaff": "",
      "dealingStaffEmail": "",
      "dealingStaffPhone": "",
      "staff": "",
      "submittedAt": "28 Oct 2026",
      "viewers": [
        "PI",
        "Co-PI"
      ],
      "coPiInvites": [],
      "budgetLines": [
        {
          "label": "Equipment",
          "amount": "₹13,50,000"
        },
        {
          "label": "Non-Equipment",
          "amount": "₹15,75,000"
        },
        {
          "label": "Salary Component",
          "amount": "₹15,75,000"
        },
        {
          "label": "Overheads @ 20%",
          "amount": "₹9,00,000"
        },
        {
          "label": "Total",
          "amount": "₹54,00,000"
        }
      ],
      "commentLog": [],
      "fictionalSeed": true,
      "deanAccepted": {
        "by": "Dean R&D",
        "name": "Dean R&D",
        "at": "2026-11-07T10:00:00.000Z"
      },
      "withSince": "7 Nov 2026"
    },
    {
      "id": "seed-dean-233",
      "code": "DRC/233/2026",
      "title": "Corrosion Audit of Coke Oven Batteries",
      "typeLabel": "Consultancy",
      "status": "awaiting-dean",
      "statusLabel": "Waiting for Dean's approval",
      "statusNote": "",
      "pi": "Abhijeet Laxman Sangle",
      "piCode": "P61085",
      "dept": "Metallurgical Engineering and Materials Science",
      "agency": "Tata Steel Ltd",
      "clientName": "Tata Steel Ltd",
      "clientType": "Indian Company",
      "nationality": "Indian",
      "contactPerson": "—",
      "contactPhone": "—",
      "contactEmail": "—",
      "agreementType": "Specific agreement",
      "mouRequired": true,
      "mouStatus": "In progress (MOU/2026/233)",
      "duration": "6 Months",
      "endDate": "31 May 2027",
      "ethics": "Not Required",
      "facilities": [],
      "instituteResources": {
        "additionalSpace": "nil",
        "computingResources": "nil",
        "equipmentFacilities": "nil",
        "technicalStaff": "nil"
      },
      "coPis": [],
      "coi": "No",
      "brief": "Inspection and remaining-life estimate for two coke oven batteries at Jamshedpur.",
      "total": "₹14,86,800",
      "balance": "—",
      "allotted": "—",
      "dealingStaff": "",
      "dealingStaffEmail": "",
      "dealingStaffPhone": "",
      "staff": "",
      "submittedAt": "3 Nov 2026",
      "viewers": [
        "PI",
        "Co-PI"
      ],
      "coPiInvites": [],
      "budgetLines": [
        {
          "label": "Fees",
          "amount": "₹9,00,000",
          "note": "Includes: Consultant Fee (CF), CPTS, Licensing Fee (LF) — 30% institutional share"
        },
        {
          "label": "Project staff & allowances",
          "amount": "₹1,20,000",
          "note": "Includes: Project Staff Salaries (PSS) + HRA / OCA"
        },
        {
          "label": "Operational & external services",
          "amount": "₹1,80,000",
          "note": "Includes: External Services (ES < 40% of total) + Operational Expenses (OE)"
        },
        {
          "label": "Overheads (20% of PSS, ES, OE)",
          "amount": "₹60,000"
        },
        {
          "label": "Net Project Cost",
          "amount": "₹12,60,000"
        },
        {
          "label": "GST 18%",
          "amount": "₹2,26,800"
        },
        {
          "label": "Total Project Cost",
          "amount": "₹14,86,800"
        }
      ],
      "commentLog": [],
      "fictionalSeed": true,
      "pendingWith": "dean",
      "withSince": "8 Nov 2026"
    },
    {
      "id": "seed-dean-241",
      "code": "DRC/241/2026",
      "title": "Structural Health Monitoring of Jetty Piles",
      "typeLabel": "Consultancy",
      "status": "active",
      "statusLabel": "Active",
      "statusNote": "4 months left",
      "pi": "Albert Thomas",
      "piCode": "P32287",
      "dept": "Civil Engineering",
      "agency": "Reliance Industries Ltd",
      "clientName": "Reliance Industries Ltd",
      "clientType": "Indian Company",
      "nationality": "Indian",
      "contactPerson": "—",
      "contactPhone": "—",
      "contactEmail": "—",
      "agreementType": "Specific agreement",
      "mouRequired": true,
      "mouStatus": "Yes — Active (MOU/2024/150)",
      "duration": "1 Year",
      "endDate": "15 Mar 2027",
      "ethics": "Not Required",
      "facilities": [],
      "instituteResources": {
        "additionalSpace": "nil",
        "computingResources": "nil",
        "equipmentFacilities": "nil",
        "technicalStaff": "nil"
      },
      "coPis": [],
      "coi": "No",
      "brief": "Sensors and a quarterly report on the jetty piles at Jamnagar.",
      "total": "₹25,34,640",
      "balance": "₹4,20,000",
      "allotted": "₹25,34,640",
      "dealingStaff": "Rekha Nair",
      "dealingStaffEmail": "rekha.nair@iitb.ac.in",
      "dealingStaffPhone": "Ext. 0497",
      "staff": "",
      "submittedAt": "20 Feb 2026",
      "viewers": [
        "PI",
        "Co-PI"
      ],
      "coPiInvites": [],
      "budgetLines": [
        {
          "label": "Fees",
          "amount": "₹15,00,000",
          "note": "Includes: Consultant Fee (CF), CPTS, Licensing Fee (LF) — 30% institutional share"
        },
        {
          "label": "Project staff & allowances",
          "amount": "₹2,40,000",
          "note": "Includes: Project Staff Salaries (PSS) + HRA / OCA"
        },
        {
          "label": "Operational & external services",
          "amount": "₹3,00,000",
          "note": "Includes: External Services (ES < 40% of total) + Operational Expenses (OE)"
        },
        {
          "label": "Overheads (20% of PSS, ES, OE)",
          "amount": "₹1,08,000"
        },
        {
          "label": "Net Project Cost",
          "amount": "₹21,48,000"
        },
        {
          "label": "GST 18%",
          "amount": "₹3,86,640"
        },
        {
          "label": "Total Project Cost",
          "amount": "₹25,34,640"
        }
      ],
      "commentLog": [],
      "fictionalSeed": true,
      "invoice": {
        "fictional": true,
        "no": "INV/2026/0421",
        "amount": "₹12,67,320",
        "part": "Instalment 1 of 2",
        "sentOn": "20 Oct 2026",
        "paidOn": "4 Nov 2026"
      }
    },
    {
      "id": "seed-dean-355",
      "code": "DRP/355/2025",
      "title": "Neutron Detectors from 2D Materials",
      "typeLabel": "Sponsored",
      "status": "active",
      "statusLabel": "Active",
      "statusNote": "2 months left",
      "pi": "Aftab Alam",
      "piCode": "P51848",
      "dept": "Physics",
      "agency": "BRNS",
      "clientName": "Board of Research in Nuclear Sciences",
      "clientType": "Government",
      "nationality": "Indian",
      "contactPerson": "—",
      "contactPhone": "—",
      "contactEmail": "—",
      "agreementType": "Standard Terms & Conditions",
      "mouRequired": false,
      "mouStatus": "Not required",
      "duration": "2 Years",
      "endDate": "30 Jan 2027",
      "ethics": "Not Required",
      "facilities": [],
      "instituteResources": {
        "additionalSpace": "nil",
        "computingResources": "nil",
        "equipmentFacilities": "nil",
        "technicalStaff": "nil"
      },
      "coPis": [],
      "coi": "No",
      "brief": "Thin-film neutron detectors built from boron-rich 2D materials.",
      "total": "₹27,00,000",
      "balance": "₹3,00,000",
      "allotted": "₹27,00,000",
      "dealingStaff": "Rekha Nair",
      "dealingStaffEmail": "rekha.nair@iitb.ac.in",
      "dealingStaffPhone": "Ext. 0497",
      "staff": "",
      "submittedAt": "6 Jan 2025",
      "viewers": [
        "PI",
        "Co-PI"
      ],
      "coPiInvites": [],
      "budgetLines": [
        {
          "label": "Equipment",
          "amount": "₹6,75,000"
        },
        {
          "label": "Non-Equipment",
          "amount": "₹7,87,500"
        },
        {
          "label": "Salary Component",
          "amount": "₹7,87,500"
        },
        {
          "label": "Overheads @ 20%",
          "amount": "₹4,50,000"
        },
        {
          "label": "Total",
          "amount": "₹27,00,000"
        }
      ],
      "commentLog": [],
      "fictionalSeed": true,
      "invoice": {
        "fictional": true,
        "no": "INV/2026/0451",
        "amount": "₹9,00,000",
        "part": "Instalment 2 of 3",
        "sentOn": "3 Nov 2026"
      }
    },
    {
      "id": "seed-dean-362",
      "code": "DRP/362/2026",
      "title": "Gut Microbiome Atlas of Western India",
      "typeLabel": "Sponsored",
      "status": "rejected",
      "statusLabel": "Rejected by Dean R&D",
      "statusNote": "",
      "pi": "Nivethida T.",
      "piCode": "P35469",
      "dept": "Biosciences and Bioengineering",
      "agency": "DBT",
      "clientName": "Department of Biotechnology",
      "clientType": "Government",
      "nationality": "Indian",
      "contactPerson": "—",
      "contactPhone": "—",
      "contactEmail": "—",
      "agreementType": "Standard Terms & Conditions",
      "mouRequired": false,
      "mouStatus": "Not required",
      "duration": "3 Years",
      "endDate": "31 Jul 2029",
      "ethics": "Not Required",
      "facilities": [],
      "instituteResources": {
        "additionalSpace": "nil",
        "computingResources": "nil",
        "equipmentFacilities": "nil",
        "technicalStaff": "nil"
      },
      "coPis": [],
      "coi": "No",
      "brief": "Sampling and sequencing to map gut microbiomes across Maharashtra and Gujarat.",
      "total": "₹62,00,000",
      "balance": "—",
      "allotted": "—",
      "dealingStaff": "",
      "dealingStaffEmail": "",
      "dealingStaffPhone": "",
      "staff": "",
      "submittedAt": "4 Jul 2026",
      "viewers": [
        "PI",
        "Co-PI"
      ],
      "coPiInvites": [],
      "budgetLines": [
        {
          "label": "Equipment",
          "amount": "₹15,50,000"
        },
        {
          "label": "Non-Equipment",
          "amount": "₹18,08,333"
        },
        {
          "label": "Salary Component",
          "amount": "₹18,08,334"
        },
        {
          "label": "Overheads @ 20%",
          "amount": "₹10,33,333"
        },
        {
          "label": "Total",
          "amount": "₹62,00,000"
        }
      ],
      "commentLog": [],
      "fictionalSeed": true
    },
    {
      "id": "seed-dean-310",
      "code": "DRP/310/2023",
      "title": "Solar Dryers for Smallholder Farmers",
      "typeLabel": "Sponsored",
      "status": "closed",
      "statusLabel": "Closed",
      "statusNote": "",
      "pi": "A. W. Date",
      "piCode": "P79574",
      "dept": "Centre for Technology Alternatives for Rural Areas",
      "agency": "MeitY",
      "clientName": "Ministry of Electronics & IT",
      "clientType": "Government",
      "nationality": "Indian",
      "contactPerson": "—",
      "contactPhone": "—",
      "contactEmail": "—",
      "agreementType": "Specific agreement",
      "mouRequired": true,
      "mouStatus": "Yes — Active (MOU/2023/066)",
      "duration": "3 Years",
      "endDate": "30 Jun 2026",
      "ethics": "Not Required",
      "facilities": [],
      "instituteResources": {
        "additionalSpace": "nil",
        "computingResources": "nil",
        "equipmentFacilities": "nil",
        "technicalStaff": "nil"
      },
      "coPis": [],
      "coi": "No",
      "brief": "Low-cost solar dryers with sensor logging, field-tested in Nashik.",
      "total": "₹15,00,000",
      "balance": "₹0",
      "allotted": "₹15,00,000",
      "dealingStaff": "Rekha Nair",
      "dealingStaffEmail": "rekha.nair@iitb.ac.in",
      "dealingStaffPhone": "Ext. 0497",
      "staff": "",
      "submittedAt": "10 May 2023",
      "viewers": [
        "PI",
        "Co-PI"
      ],
      "coPiInvites": [],
      "budgetLines": [
        {
          "label": "Equipment",
          "amount": "₹3,75,000"
        },
        {
          "label": "Non-Equipment",
          "amount": "₹4,37,500"
        },
        {
          "label": "Salary Component",
          "amount": "₹4,37,500"
        },
        {
          "label": "Overheads @ 20%",
          "amount": "₹2,50,000"
        },
        {
          "label": "Total",
          "amount": "₹15,00,000"
        }
      ],
      "commentLog": [],
      "fictionalSeed": true
    },
    {
      "id": "seed-dean-415",
      "code": "DRP/415/2026",
      "title": "Monsoon Extremes Forecasting with AI",
      "typeLabel": "Sponsored",
      "status": "awaiting-dean",
      "statusLabel": "Waiting for Dean's approval",
      "statusNote": "",
      "pi": "Akshaya C. Nikumbh",
      "piCode": "P34047",
      "dept": "Climate Studies",
      "agency": "ANRF",
      "clientName": "Anusandhan National Research Foundation",
      "clientType": "Government",
      "nationality": "Indian",
      "contactPerson": "—",
      "contactPhone": "—",
      "contactEmail": "—",
      "agreementType": "Standard Terms & Conditions",
      "mouRequired": false,
      "mouStatus": "Not required",
      "duration": "3 Years",
      "endDate": "31 Oct 2029",
      "ethics": "Not Required",
      "facilities": [],
      "instituteResources": {
        "additionalSpace": "nil",
        "computingResources": "nil",
        "equipmentFacilities": "nil",
        "technicalStaff": "nil"
      },
      "coPis": [],
      "coi": "No",
      "brief": "Machine-learning forecasts of extreme rainfall days for Mumbai and the Konkan coast.",
      "total": "₹39,00,000",
      "balance": "—",
      "allotted": "—",
      "dealingStaff": "",
      "dealingStaffEmail": "",
      "dealingStaffPhone": "",
      "staff": "",
      "submittedAt": "30 Oct 2026",
      "viewers": [
        "PI",
        "Co-PI"
      ],
      "coPiInvites": [],
      "budgetLines": [
        {
          "label": "Equipment",
          "amount": "₹9,75,000"
        },
        {
          "label": "Non-Equipment",
          "amount": "₹11,37,500"
        },
        {
          "label": "Salary Component",
          "amount": "₹11,37,500"
        },
        {
          "label": "Overheads @ 20%",
          "amount": "₹6,50,000"
        },
        {
          "label": "Total",
          "amount": "₹39,00,000"
        }
      ],
      "commentLog": [],
      "fictionalSeed": true,
      "pendingWith": "dean",
      "withSince": "7 Nov 2026"
    },
    {
      "id": "seed-dean-250",
      "code": "DRC/250/2026",
      "title": "Land-Use Mapping for the Metro Corridor",
      "typeLabel": "Consultancy",
      "status": "active",
      "statusLabel": "Active",
      "statusNote": "Ends Jun 2027",
      "pi": "Alok Porwal",
      "piCode": "P89494",
      "dept": "Centre of Studies in Resources Engineering",
      "agency": "Mumbai Metropolitan Region Development Authority",
      "clientName": "Mumbai Metropolitan Region Development Authority",
      "clientType": "Government",
      "nationality": "Indian",
      "contactPerson": "—",
      "contactPhone": "—",
      "contactEmail": "—",
      "agreementType": "Standard Terms & Conditions",
      "mouRequired": false,
      "mouStatus": "Not required",
      "duration": "1 Year",
      "endDate": "30 Jun 2027",
      "ethics": "Not Required",
      "facilities": [],
      "instituteResources": {
        "additionalSpace": "nil",
        "computingResources": "nil",
        "equipmentFacilities": "nil",
        "technicalStaff": "nil"
      },
      "coPis": [],
      "coi": "No",
      "brief": "Satellite land-use maps along the planned Metro Line 11 corridor.",
      "total": "₹11,65,840",
      "balance": "₹3,80,000",
      "allotted": "₹11,65,840",
      "dealingStaff": "Rekha Nair",
      "dealingStaffEmail": "rekha.nair@iitb.ac.in",
      "dealingStaffPhone": "Ext. 0497",
      "staff": "",
      "submittedAt": "3 Jun 2026",
      "viewers": [
        "PI",
        "Co-PI"
      ],
      "coPiInvites": [],
      "budgetLines": [
        {
          "label": "Fees",
          "amount": "₹7,00,000",
          "note": "Includes: Consultant Fee (CF), CPTS, Licensing Fee (LF) — 30% institutional share"
        },
        {
          "label": "Project staff & allowances",
          "amount": "₹1,50,000",
          "note": "Includes: Project Staff Salaries (PSS) + HRA / OCA"
        },
        {
          "label": "Operational & external services",
          "amount": "₹90,000",
          "note": "Includes: External Services (ES < 40% of total) + Operational Expenses (OE)"
        },
        {
          "label": "Overheads (20% of PSS, ES, OE)",
          "amount": "₹48,000"
        },
        {
          "label": "Net Project Cost",
          "amount": "₹9,88,000"
        },
        {
          "label": "GST 18%",
          "amount": "₹1,77,840"
        },
        {
          "label": "Total Project Cost",
          "amount": "₹11,65,840"
        }
      ],
      "commentLog": [],
      "fictionalSeed": true,
      "invoice": {
        "fictional": true,
        "no": "INV/2026/0395",
        "amount": "₹5,82,920",
        "part": "Instalment 1 of 2",
        "sentOn": "8 Oct 2026"
      }
    },
    {
      "id": "seed-dean-420",
      "code": "DRP/420/2026",
      "title": "Hydrogen Storage in Metal Hydrides",
      "typeLabel": "Sponsored",
      "status": "dean-accepted",
      "statusLabel": "Accepted — waiting for MOU",
      "statusNote": "",
      "pi": "Anish Modi",
      "piCode": "P24689",
      "dept": "Energy Science and Engineering",
      "agency": "DST",
      "clientName": "Department of Science & Technology",
      "clientType": "Government",
      "nationality": "Indian",
      "contactPerson": "—",
      "contactPhone": "—",
      "contactEmail": "—",
      "agreementType": "Specific agreement",
      "mouRequired": true,
      "mouStatus": "In progress (MOU/2026/420)",
      "duration": "3 Years",
      "endDate": "31 Jan 2030",
      "ethics": "Not Required",
      "facilities": [],
      "instituteResources": {
        "additionalSpace": "nil",
        "computingResources": "nil",
        "equipmentFacilities": "nil",
        "technicalStaff": "nil"
      },
      "coPis": [],
      "coi": "No",
      "brief": "Metal-hydride tanks for safe hydrogen storage on small vehicles.",
      "total": "₹44,00,000",
      "balance": "—",
      "allotted": "—",
      "dealingStaff": "",
      "dealingStaffEmail": "",
      "dealingStaffPhone": "",
      "staff": "",
      "submittedAt": "29 Oct 2026",
      "viewers": [
        "PI",
        "Co-PI"
      ],
      "coPiInvites": [],
      "budgetLines": [
        {
          "label": "Equipment",
          "amount": "₹11,00,000"
        },
        {
          "label": "Non-Equipment",
          "amount": "₹12,83,333"
        },
        {
          "label": "Salary Component",
          "amount": "₹12,83,334"
        },
        {
          "label": "Overheads @ 20%",
          "amount": "₹7,33,333"
        },
        {
          "label": "Total",
          "amount": "₹44,00,000"
        }
      ],
      "commentLog": [],
      "fictionalSeed": true,
      "deanAccepted": {
        "by": "Dean R&D",
        "name": "Dean R&D",
        "at": "2026-11-07T10:00:00.000Z"
      },
      "withSince": "7 Nov 2026"
    }
  ],
  "mous": [
    {
      "id": "seed-mou-045",
      "code": "MOU/2026/045",
      "title": "Smart Campus Sensor Network",
      "party": "Department of Science & Technology",
      "partyType": "Government",
      "purpose": "Terms for the DST-sponsored project DRP/045/2026, including project staff the grant may support",
      "projectCode": "DRP/045/2026",
      "projectTitle": "Smart Campus Sensor Network",
      "project": "(DRP/045/2026) Smart Campus Sensor Network",
      "guide": "(A4J7O2) Anirudha Joshi · Industrial Design Centre",
      "piCode": "A4J7O2",
      "pi": "Anirudha Joshi",
      "status": "Active",
      "statusLabel": "Active",
      "pendingWith": null,
      "category": "Sponsored research",
      "mouType": "Research Agreement",
      "duration": "Until Oct 2029",
      "validity": "Until Oct 2029",
      "signingDate": "27 Oct 2026",
      "value": "₹25,00,000",
      "remarks": "",
      "submittedAt": "13 Oct 2026",
      "attachments": [
        "Draft_DST_Sponsored_Research_Agreement.docx",
        "DST_Agreement_v2_MOU_team.docx",
        "DST_Agreement_v3_final.docx",
        "DST_Sponsored_Research_Agreement_DRP045_signed.pdf"
      ],
      "staffPositions": [
        {
          "grade": "A3",
          "title": "Project Research Assistant",
          "allowed": 3
        },
        {
          "grade": "A2",
          "title": "Project Associate",
          "allowed": 2
        },
        {
          "grade": "O3",
          "title": "Junior Research Fellow",
          "allowed": 1
        },
        {
          "grade": "O2",
          "title": "Senior Research Fellow",
          "allowed": 1
        }
      ],
      "staffClauseNote": "Clause 6 — Project staff, paid from the Salary head for the project term.",
      "history": [
        "Submitted to the MOU Team",
        "Cleared by Legal",
        "Dean R&D signed",
        "DST countersigned"
      ],
      "commentLog": [],
      "statusTrail": [
        {
          "at": "MOU Team",
          "when": "2026-10-13T10:00:00.000Z",
          "note": "Submitted by PI"
        },
        {
          "at": "Lawyers",
          "when": "2026-10-29T10:00:00.000Z",
          "note": "Cleared"
        },
        {
          "at": "Dean",
          "when": "2026-11-19T10:00:00.000Z",
          "note": "Signed"
        },
        {
          "at": "Active",
          "when": "2026-11-27T10:00:00.000Z",
          "note": "Countersigned by DST"
        }
      ],
      "versions": [
        {
          "n": 1,
          "file": "Draft_DST_Sponsored_Research_Agreement.docx",
          "by": "Anirudha Joshi",
          "byRole": "pi",
          "at": "13 Oct 2026",
          "comment": "First draft from the DST template",
          "kind": "draft"
        },
        {
          "n": 2,
          "file": "DST_Agreement_v2_MOU_team.docx",
          "by": "MOU team",
          "byRole": "mou",
          "at": "18 Oct 2026",
          "comment": "IP and publication clauses aligned with IITB terms",
          "kind": "draft"
        },
        {
          "n": 3,
          "file": "DST_Agreement_v3_final.docx",
          "by": "MOU team",
          "byRole": "mou",
          "at": "22 Oct 2026",
          "comment": "Agreed with DST",
          "kind": "final"
        },
        {
          "n": 4,
          "file": "DST_Sponsored_Research_Agreement_DRP045_signed.pdf",
          "by": "MOU team",
          "byRole": "mou",
          "at": "27 Oct 2026",
          "comment": "Signed copy",
          "kind": "signed"
        }
      ],
      "mouMember": {
        "name": "Shraddha Ganu",
        "designation": "Senior Project Technical Assistant",
        "email": "shraddhak@iitb.ac.in",
        "ext": "0175"
      }
    },
    {
      "id": "seed-mou-042",
      "code": "MOU/2026/042",
      "title": "Joint Research and Student Exchange",
      "party": "Acme Labs Pvt Ltd",
      "partyType": "Private",
      "mouType": "MOU",
      "category": "Industry partnership",
      "purpose": "Joint research and student exchange",
      "duration": "3 Years",
      "attachments": [
        "Draft_MOU_Acme_Labs.docx"
      ],
      "statusTrail": [
        {
          "at": "MOU Team",
          "when": "2026-11-07T10:00:00.000Z",
          "note": "Submitted by PI"
        }
      ],
      "projectCode": "",
      "projectTitle": "",
      "project": "—",
      "guide": "(A4J7O2) Anirudha Joshi · Industrial Design Centre",
      "piCode": "A4J7O2",
      "pi": "Anirudha Joshi",
      "status": "With MOU team",
      "statusLabel": "With MOU team",
      "pendingWith": "mou",
      "validity": "3 years",
      "value": "—",
      "remarks": "",
      "submittedAt": "7 Nov 2026",
      "history": [
        "Submitted to the MOU Team"
      ],
      "commentLog": [
        {
          "by": "Anirudha Joshi",
          "role": "pi",
          "text": "Submitting for MOU Team review.",
          "at": "7 Nov 2026"
        }
      ],
      "versions": [
        {
          "n": 1,
          "file": "Draft_MOU_Acme_Labs.docx",
          "by": "Anirudha Joshi",
          "byRole": "pi",
          "at": "7 Nov 2026",
          "comment": "First draft — Acme asked for a 3-year term",
          "kind": "draft"
        }
      ],
      "mouMember": {
        "name": "Manisha Pankaj Pulate",
        "designation": "Technical Officer",
        "email": "manisha.pulate@iitb.ac.in",
        "ext": "0635"
      }
    },
    {
      "id": "seed-mou-018",
      "code": "MOU/2024/018",
      "title": "Ergonomic Redesign of the Mahindra Assembly Line",
      "party": "Mahindra & Mahindra",
      "partyType": "Private",
      "purpose": "Master agreement covering consultancy engagements",
      "projectCode": "DRC/198/2026",
      "projectTitle": "Ergonomic Redesign — Mahindra Assembly Line",
      "project": "(DRC/198/2026) Ergonomic Redesign — Mahindra Assembly Line",
      "guide": "(A4J7O2) Anirudha Joshi · Industrial Design Centre",
      "piCode": "A4J7O2",
      "pi": "Anirudha Joshi",
      "status": "Active",
      "statusLabel": "Active",
      "pendingWith": null,
      "validity": "Until Feb 2028",
      "value": "—",
      "remarks": "",
      "submittedAt": "22 Mar 2024",
      "history": [
        "Submitted to the MOU Team",
        "Cleared by Legal",
        "Shrikrishna V. Kulkarni (Dean R&D) approved — forwarded to client",
        "Client signature recorded",
        "Institute signature — marked Active"
      ],
      "commentLog": [
        {
          "by": "Anirudha Joshi",
          "role": "pi",
          "text": "Submitting for MOU Team review.",
          "at": "12 Mar 2024"
        },
        {
          "by": "MOU Team",
          "role": "mou",
          "text": "Cleared, forwarded to Lawyers.",
          "at": "15 Mar 2024"
        },
        {
          "by": "Legal Desk",
          "role": "legal",
          "text": "Cleared, forwarded to Dean.",
          "at": "22 Mar 2024"
        },
        {
          "by": "Shrikrishna V. Kulkarni",
          "role": "dean",
          "text": "Signed and activated.",
          "at": "30 Mar 2024"
        }
      ],
      "staffPositions": [
        {
          "grade": "A2",
          "title": "Project Associate",
          "allowed": 2
        },
        {
          "grade": "A3",
          "title": "Project Research Assistant",
          "allowed": 1
        }
      ],
      "staffClauseNote": "Schedule B — Consultancy staff for the engagement period.",
      "signingDate": "19 Apr 2024",
      "mouType": "Master Agreement",
      "versions": [
        {
          "n": 1,
          "file": "Master_Agreement_2024_signed.pdf",
          "by": "MOU team",
          "byRole": "mou",
          "at": "19 Apr 2024",
          "comment": "Signed copy",
          "kind": "signed"
        }
      ],
      "openToMoreProjects": true,
      "attachments": [
        "Master_Agreement_2024_signed.pdf"
      ],
      "mouMember": {
        "name": "Taran Kapoor",
        "designation": "Senior Project Assistant",
        "email": "taran@ircc.iitb.ac.in",
        "ext": "0621"
      }
    },
    {
      "id": "seed-mou-210",
      "code": "MOU/2026/210",
      "title": "Inclusive Wayfinding Signage for Public Transit Hubs",
      "party": "Ministry of Electronics & IT",
      "partyType": "Government",
      "mouType": "MOU",
      "category": "Research collaboration",
      "purpose": "Framework for inclusive design research collaboration",
      "projectTitle": "Inclusive Wayfinding Signage for Public Transit Hubs",
      "guide": "(P44165) Arun Mascarenhas · Industrial Design Centre",
      "piCode": "P44165",
      "pi": "Arun Mascarenhas",
      "status": "With client",
      "statusLabel": "With client",
      "pendingWith": "client",
      "duration": "2 Years",
      "validity": "2 years",
      "value": "—",
      "remarks": "",
      "submittedAt": "26 Oct 2026",
      "attachments": [
        "Draft_MOU_MeitY_Signage.docx",
        "MeitY_Signage_v2_client.docx"
      ],
      "history": [
        "Submitted to the MOU Team"
      ],
      "statusTrail": [
        {
          "at": "MOU Team",
          "when": "2026-10-26T10:00:00.000Z",
          "note": "Submitted by PI"
        }
      ],
      "commentLog": [
        {
          "by": "Arun Mascarenhas",
          "role": "pi",
          "text": "Submitting for MOU Team review.",
          "at": "29 Oct 2026"
        }
      ],
      "staffPositions": [
        {
          "grade": "A3",
          "title": "Project Research Assistant",
          "allowed": 2
        },
        {
          "grade": "O3",
          "title": "Junior Research Fellow",
          "allowed": 1
        }
      ],
      "versions": [
        {
          "n": 1,
          "file": "Draft_MOU_MeitY_Signage.docx",
          "by": "Arun Mascarenhas",
          "byRole": "pi",
          "at": "26 Oct 2026",
          "comment": "First draft",
          "kind": "draft"
        },
        {
          "n": 2,
          "file": "MeitY_Signage_v2_client.docx",
          "by": "MeitY (uploaded by MOU team)",
          "byRole": "client",
          "at": "8 Nov 2026",
          "comment": "Client wants 15% overheads, not 20%",
          "kind": "draft"
        }
      ],
      "mouMember": {
        "name": "Manisha Pankaj Pulate",
        "designation": "Technical Officer",
        "email": "manisha.pulate@iitb.ac.in",
        "ext": "0635"
      }
    },
    {
      "id": "seed-mou-511",
      "code": "MOU/2025/511",
      "title": "High-Efficiency Microchannel Cooling for Data Centre Racks",
      "party": "Department of Science & Technology",
      "partyType": "Government",
      "mouType": "MOU",
      "category": "Research collaboration",
      "purpose": "Framework for sponsored cooling-systems research collaboration",
      "projectTitle": "High-Efficiency Microchannel Cooling for Data Centre Racks",
      "guide": "(P22873) Amit Agrawal · Mechanical Engineering",
      "piCode": "P22873",
      "pi": "Amit Agrawal",
      "status": "Awaiting signatures",
      "statusLabel": "Awaiting signatures",
      "pendingWith": "dean",
      "duration": "5 Years",
      "validity": "5 Years",
      "value": "—",
      "remarks": "",
      "submittedAt": "1 Oct 2026",
      "attachments": [
        "Draft_MOU_DST_Cooling.docx",
        "DST_Cooling_v2_MOU_team.docx",
        "DST_Cooling_v3_final.docx"
      ],
      "history": [
        "Submitted to the MOU Team",
        "MOU Team forwarded to Lawyers",
        "Lawyers cleared — forwarded to Dean"
      ],
      "statusTrail": [
        {
          "at": "MOU Team",
          "when": "2026-10-01T10:00:00.000Z",
          "note": "Submitted by PI"
        },
        {
          "at": "Lawyers",
          "when": "2026-10-08T10:00:00.000Z",
          "note": "Forwarded to Lawyers"
        },
        {
          "at": "Dean",
          "when": "2026-10-18T10:00:00.000Z",
          "note": "Lawyers cleared — forwarded to Dean"
        }
      ],
      "commentLog": [
        {
          "by": "Amit Agrawal",
          "role": "pi",
          "text": "Submitting for MOU Team review.",
          "at": "14 Sep 2025"
        },
        {
          "by": "MOU Team",
          "role": "mou",
          "text": "Cleared, forwarded to Lawyers.",
          "at": "18 Sep 2025"
        },
        {
          "by": "Legal Desk",
          "role": "legal",
          "text": "Cleared, forwarded to Dean.",
          "at": "26 Sept 2025"
        }
      ],
      "staffPositions": [
        {
          "grade": "A2",
          "title": "Project Associate",
          "allowed": 2
        },
        {
          "grade": "O2",
          "title": "Senior Research Fellow",
          "allowed": 1
        }
      ],
      "versions": [
        {
          "n": 1,
          "file": "Draft_MOU_DST_Cooling.docx",
          "by": "Amit Agrawal",
          "byRole": "pi",
          "at": "1 Oct 2026",
          "comment": "First draft",
          "kind": "draft"
        },
        {
          "n": 2,
          "file": "DST_Cooling_v2_MOU_team.docx",
          "by": "MOU team",
          "byRole": "mou",
          "at": "18 Oct 2026",
          "comment": "Liability clause rewritten",
          "kind": "draft"
        },
        {
          "n": 3,
          "file": "DST_Cooling_v3_final.docx",
          "by": "MOU team",
          "byRole": "mou",
          "at": "7 Nov 2026",
          "comment": "Agreed with DST",
          "kind": "final"
        }
      ],
      "mouMember": {
        "name": "Shraddha Ganu",
        "designation": "Senior Project Technical Assistant",
        "email": "shraddhak@iitb.ac.in",
        "ext": "0175"
      }
    },
    {
      "title": "5G Testbed for Rural Broadband",
      "purpose": "",
      "projectTitle": "5G Testbed for Rural Broadband",
      "guide": "(P19949) Abhay Karandikar · Electrical Engineering",
      "statusLabel": "Active",
      "remarks": "",
      "attachments": [],
      "history": [
        "Submitted to the MOU Team"
      ],
      "statusTrail": [],
      "commentLog": [],
      "staffPositions": [],
      "versions": [
        {
          "n": 1,
          "file": "MOU_2026_377_draft.docx",
          "by": "Abhay Karandikar",
          "byRole": "pi",
          "at": "14 Mar 2026",
          "comment": "First draft",
          "kind": "draft"
        }
      ],
      "fictionalSeed": true,
      "id": "seed-mou-377",
      "code": "MOU/2026/377",
      "party": "Department of Science & Technology",
      "partyType": "Government",
      "mouType": "Research Agreement",
      "category": "Sponsored research",
      "mouKind": "standard",
      "projectCode": "DRP/377/2026",
      "pi": "Abhay Karandikar",
      "piCode": "P19949",
      "dept": "Electrical Engineering",
      "status": "Active",
      "pendingWith": "",
      "duration": "3 Years",
      "validity": "3 years",
      "value": "₹96,00,000",
      "submittedAt": "14 Mar 2026",
      "signingDate": "6 Apr 2026",
      "mouMember": {
        "name": "Shraddha Ganu",
        "designation": "Senior Project Technical Assistant",
        "email": "shraddhak@iitb.ac.in",
        "ext": "0175"
      }
    },
    {
      "title": "Low-Carbon Catalysts for Green Ammonia",
      "purpose": "",
      "projectTitle": "Low-Carbon Catalysts for Green Ammonia",
      "guide": "(P74888) Abhijit Chatterjee · Chemical Engineering",
      "statusLabel": "With client",
      "remarks": "",
      "attachments": [],
      "history": [
        "Submitted to the MOU Team"
      ],
      "statusTrail": [],
      "commentLog": [],
      "staffPositions": [],
      "versions": [
        {
          "n": 1,
          "file": "MOU_2026_391_draft.docx",
          "by": "Abhijit Chatterjee",
          "byRole": "pi",
          "at": "6 Nov 2026",
          "comment": "First draft",
          "kind": "draft"
        }
      ],
      "fictionalSeed": true,
      "id": "seed-mou-391",
      "code": "MOU/2026/391",
      "party": "CSIR – National Chemical Laboratory",
      "partyType": "Government",
      "mouType": "MOU",
      "category": "Research collaboration",
      "mouKind": "specific",
      "projectCode": "DRP/391/2026",
      "pi": "Abhijit Chatterjee",
      "piCode": "P74888",
      "dept": "Chemical Engineering",
      "status": "With client",
      "pendingWith": "client",
      "duration": "3 Years",
      "validity": "3 years",
      "value": "₹54,00,000",
      "submittedAt": "6 Nov 2026",
      "mouMember": {
        "name": "Taran Kapoor",
        "designation": "Senior Project Assistant",
        "email": "taran@ircc.iitb.ac.in",
        "ext": "0621"
      }
    },
    {
      "title": "Hydrogen Storage in Metal Hydrides",
      "purpose": "",
      "projectTitle": "Hydrogen Storage in Metal Hydrides",
      "guide": "(P24689) Anish Modi · Energy Science and Engineering",
      "statusLabel": "Awaiting signatures",
      "remarks": "",
      "attachments": [],
      "history": [
        "Submitted to the MOU Team"
      ],
      "statusTrail": [],
      "commentLog": [],
      "staffPositions": [],
      "versions": [
        {
          "n": 1,
          "file": "MOU_2026_420_draft.docx",
          "by": "Anish Modi",
          "byRole": "pi",
          "at": "8 Nov 2026",
          "comment": "First draft",
          "kind": "draft"
        }
      ],
      "fictionalSeed": true,
      "id": "seed-mou-420",
      "code": "MOU/2026/420",
      "party": "Department of Science & Technology",
      "partyType": "Government",
      "mouType": "Research Agreement",
      "category": "Sponsored research",
      "mouKind": "standard",
      "projectCode": "DRP/420/2026",
      "pi": "Anish Modi",
      "piCode": "P24689",
      "dept": "Energy Science and Engineering",
      "status": "Awaiting signatures",
      "pendingWith": "dean",
      "duration": "3 Years",
      "validity": "3 years",
      "value": "₹44,00,000",
      "submittedAt": "8 Nov 2026",
      "mouMember": {
        "name": "Manisha Pankaj Pulate",
        "designation": "Technical Officer",
        "email": "manisha.pulate@iitb.ac.in",
        "ext": "0635"
      }
    },
    {
      "title": "Corrosion Audit of Coke Oven Batteries",
      "purpose": "",
      "projectTitle": "Corrosion Audit of Coke Oven Batteries",
      "guide": "(P61085) Abhijeet Laxman Sangle · Metallurgical Engineering and Materials Science",
      "statusLabel": "With MOU team",
      "remarks": "",
      "attachments": [],
      "history": [
        "Submitted to the MOU Team"
      ],
      "statusTrail": [],
      "commentLog": [],
      "staffPositions": [],
      "versions": [
        {
          "n": 1,
          "file": "MOU_2026_233_draft.docx",
          "by": "Abhijeet Laxman Sangle",
          "byRole": "pi",
          "at": "9 Nov 2026",
          "comment": "First draft",
          "kind": "draft"
        }
      ],
      "fictionalSeed": true,
      "id": "seed-mou-233",
      "code": "MOU/2026/233",
      "party": "Tata Steel Ltd",
      "partyType": "Indian Company",
      "mouType": "Consultancy Agreement",
      "category": "Industry consultancy",
      "mouKind": "standard",
      "projectCode": "DRC/233/2026",
      "pi": "Abhijeet Laxman Sangle",
      "piCode": "P61085",
      "dept": "Metallurgical Engineering and Materials Science",
      "status": "With MOU team",
      "pendingWith": "mou",
      "duration": "6 Months",
      "validity": "6 months",
      "value": "₹12,69,600",
      "submittedAt": "9 Nov 2026"
    },
    {
      "title": "Structural Health Monitoring of Jetty Piles",
      "purpose": "",
      "projectTitle": "Structural Health Monitoring of Jetty Piles",
      "guide": "(P32287) Albert Thomas · Civil Engineering",
      "statusLabel": "Active",
      "remarks": "",
      "attachments": [],
      "history": [
        "Submitted to the MOU Team"
      ],
      "statusTrail": [],
      "commentLog": [],
      "staffPositions": [],
      "versions": [
        {
          "n": 1,
          "file": "MOU_2024_150_draft.docx",
          "by": "Albert Thomas",
          "byRole": "pi",
          "at": "2 Jan 2024",
          "comment": "First draft",
          "kind": "draft"
        }
      ],
      "fictionalSeed": true,
      "id": "seed-mou-150",
      "code": "MOU/2024/150",
      "party": "Reliance Industries Ltd",
      "partyType": "Indian Company",
      "mouType": "Master Agreement",
      "category": "Industry partnership",
      "mouKind": "master",
      "openToMoreProjects": true,
      "projectCode": "DRC/241/2026",
      "pi": "Albert Thomas",
      "piCode": "P32287",
      "dept": "Civil Engineering",
      "status": "Active",
      "pendingWith": "",
      "duration": "3 Years",
      "validity": "3 years",
      "value": "—",
      "submittedAt": "2 Jan 2024",
      "signingDate": "10 Jan 2024",
      "mouMember": {
        "name": "Taran Kapoor",
        "designation": "Senior Project Assistant",
        "email": "taran@ircc.iitb.ac.in",
        "ext": "0621"
      }
    },
    {
      "title": "University of Melbourne",
      "purpose": "",
      "projectTitle": "",
      "guide": "(P51848) Aftab Alam · Physics",
      "statusLabel": "Abandoned",
      "remarks": "",
      "attachments": [],
      "history": [
        "Submitted to the MOU Team"
      ],
      "statusTrail": [],
      "commentLog": [],
      "staffPositions": [],
      "versions": [
        {
          "n": 1,
          "file": "MOU_2025_090_draft.docx",
          "by": "Aftab Alam",
          "byRole": "pi",
          "at": "2 Mar 2025",
          "comment": "First draft",
          "kind": "draft"
        }
      ],
      "fictionalSeed": true,
      "id": "seed-mou-090",
      "code": "MOU/2025/090",
      "party": "University of Melbourne",
      "partyType": "Foreign Institution",
      "mouType": "MOU",
      "category": "Academic collaboration",
      "mouKind": "standard",
      "projectCode": "",
      "pi": "Aftab Alam",
      "piCode": "P51848",
      "dept": "Physics",
      "status": "Abandoned",
      "pendingWith": "",
      "duration": "5 Years",
      "validity": "5 years",
      "value": "—",
      "submittedAt": "2 Mar 2025",
      "mouMember": {
        "name": "Shraddha Ganu",
        "designation": "Senior Project Technical Assistant",
        "email": "shraddhak@iitb.ac.in",
        "ext": "0175"
      }
    },
    {
      "title": "Siemens Healthineers",
      "purpose": "",
      "projectTitle": "",
      "guide": "(P92754) Abir De · Computer Science and Engineering",
      "statusLabel": "With PI",
      "remarks": "",
      "attachments": [],
      "history": [
        "Submitted to the MOU Team"
      ],
      "statusTrail": [],
      "commentLog": [],
      "staffPositions": [],
      "versions": [
        {
          "n": 1,
          "file": "MOU_2026_300_draft.docx",
          "by": "Abir De",
          "byRole": "pi",
          "at": "7 Nov 2026",
          "comment": "First draft",
          "kind": "draft"
        }
      ],
      "fictionalSeed": true,
      "id": "seed-mou-300",
      "code": "MOU/2026/300",
      "party": "Siemens Healthineers",
      "partyType": "Multi National Company",
      "mouType": "Research Agreement",
      "category": "Industry partnership",
      "mouKind": "specific",
      "projectCode": "",
      "pi": "Abir De",
      "piCode": "P92754",
      "dept": "Computer Science and Engineering",
      "status": "With PI",
      "pendingWith": "pi",
      "duration": "2 Years",
      "validity": "2 years",
      "value": "₹30,00,000",
      "submittedAt": "7 Nov 2026",
      "mouMember": {
        "name": "Shraddha Ganu",
        "designation": "Senior Project Technical Assistant",
        "email": "shraddhak@iitb.ac.in",
        "ext": "0175"
      }
    },
    {
      "title": "Solar Dryers for Smallholder Farmers",
      "purpose": "",
      "projectTitle": "Solar Dryers for Smallholder Farmers",
      "guide": "(P79574) A. W. Date · Centre for Technology Alternatives for Rural Areas",
      "statusLabel": "Active",
      "remarks": "",
      "attachments": [],
      "history": [
        "Submitted to the MOU Team"
      ],
      "statusTrail": [],
      "commentLog": [],
      "staffPositions": [],
      "versions": [
        {
          "n": 1,
          "file": "MOU_2023_066_draft.docx",
          "by": "A. W. Date",
          "byRole": "pi",
          "at": "12 May 2023",
          "comment": "First draft",
          "kind": "draft"
        }
      ],
      "fictionalSeed": true,
      "id": "seed-mou-066",
      "code": "MOU/2023/066",
      "party": "Ministry of Electronics & IT",
      "partyType": "Government",
      "mouType": "Research Agreement",
      "category": "Sponsored research",
      "mouKind": "standard",
      "projectCode": "DRP/310/2023",
      "pi": "A. W. Date",
      "piCode": "P79574",
      "dept": "Centre for Technology Alternatives for Rural Areas",
      "status": "Active",
      "pendingWith": "",
      "duration": "3 Years",
      "validity": "3 years",
      "value": "₹15,00,000",
      "submittedAt": "12 May 2023",
      "signingDate": "30 Jun 2023",
      "mouMember": {
        "name": "Taran Kapoor",
        "designation": "Senior Project Assistant",
        "email": "taran@ircc.iitb.ac.in",
        "ext": "0621"
      }
    }
  ],
  "ipr": [
    {
      "id": "seed-ipr-dean-002",
      "idfCode": "IDF/CR/2026/002",
      "filingCode": "",
      "title": "Smart Campus Sensor Network — Software Documentation",
      "type": "Copyright",
      "category": "ICT / Smart campus",
      "trl": "TRL 4 — Demonstration in lab environment",
      "applicant": "Anirudha Joshi",
      "pi": "Anirudha Joshi",
      "piCode": "A4J7O2",
      "guide": "(A4J7O2) Anirudha Joshi — Industrial Design Centre",
      "funding": "DST Water Mission Grant",
      "inventors": [
        {
          "name": "Anirudha Joshi",
          "code": "A4J7O2",
          "desig": "Professor",
          "dept": "Industrial Design Centre",
          "phone": "+91 11111 XXXXX",
          "address": "Type 5, IIT Bombay Staff Quarters, Powai, Mumbai – 400076, Maharashtra, India",
          "email": "a4j7o2@iitb.ac.in"
        }
      ],
      "description": "Software documentation and source disclosure for the campus sensor network data pipeline.",
      "copyrightWork": {
        "origTitle": "Smart Campus Sensor Network — Source Documentation",
        "origLanguage": "English",
        "origParticulars": "Literary work — source code documentation and interface specifications, unpublished.",
        "firstPubName": "IIT Bombay IRCC",
        "firstPubCountry": "India",
        "firstPubAddress": "IRCC, IIT Bombay, Powai, Mumbai 400076",
        "firstPubDate": "2026-04-08",
        "registeredElsewhere": "no"
      },
      "attachments": [
        "Disclosure_SmartCampus_CR.docx"
      ],
      "draftBody": [
        {
          "text": "COPYRIGHT DISCLOSURE — DRAFT",
          "mark": null
        },
        {
          "text": "Title: Smart Campus Sensor Network — Software Documentation",
          "mark": null
        },
        {
          "text": "This disclosure covers source documentation and interface specifications for the campus sensor network.",
          "mark": null
        },
        {
          "text": "Inventorship and ownership vest with IIT Bombay per institute IP policy.",
          "mark": "ins",
          "by": "IPR Team",
          "note": "Policy clause"
        }
      ],
      "prior": "None known to the inventors.",
      "licensing": "Campus operations / IRCC",
      "licensee": "—",
      "publication": "No — filing precedes any publication",
      "status": "Pending Dean Approval",
      "statusLabel": "Pending Dean Approval",
      "pendingWith": "dean",
      "remarks": "Reviewed by IPR Team — awaiting Dean approval before Lawyers.",
      "submittedAt": "8 Apr 2026",
      "history": [
        "Submitted to the IPR Team",
        "IPR Team forwarded to the Dean for approval"
      ],
      "commentLog": [
        {
          "by": "IPR Team",
          "role": "iprt",
          "text": "Reviewed disclosure, forwarded to Dean for approval.",
          "at": "7 Apr 2026"
        }
      ]
    },
    {
      "id": "seed-ipr-legal-012",
      "idfCode": "IDF/PAT/2025/012",
      "filingCode": "",
      "title": "Low-cost Water Purification Device",
      "type": "Patent",
      "category": "Energy and environment",
      "trl": "TRL 5 — Technology validated in relevant environment",
      "applicant": "Anirudha Joshi",
      "pi": "Anirudha Joshi",
      "piCode": "A4J7O2",
      "guide": "(A4J7O2) Anirudha Joshi — Industrial Design Centre",
      "funding": "Institute seed grant",
      "inventors": [
        {
          "name": "Anirudha Joshi",
          "code": "A4J7O2",
          "desig": "Professor",
          "dept": "Industrial Design Centre",
          "phone": "+91 11111 XXXXX",
          "address": "Room 214, Hostel 15, IIT Bombay, Powai, Mumbai – 400076, Maharashtra, India",
          "email": "a4j7o2@iitb.ac.in"
        },
        {
          "name": "Wricha Mishra",
          "code": "P41039",
          "desig": "Associate Professor",
          "dept": "Industrial Design Centre",
          "phone": "+91 11111 XXXXX",
          "address": "Type 3, IIT Bombay Staff Quarters, Powai, Mumbai – 400076, Maharashtra, India",
          "email": "p41039@iitb.ac.in"
        }
      ],
      "description": "A low-cost gravity-fed purification cartridge for community water points.",
      "attachments": [
        "Disclosure_WaterPurifier_PAT.docx"
      ],
      "draftBody": [
        {
          "text": "PATENT DISCLOSURE — DRAFT",
          "mark": null
        },
        {
          "text": "Title: Low-cost Water Purification Device",
          "mark": null
        },
        {
          "text": "1. Field. Portable / community-scale water purification.",
          "mark": null
        },
        {
          "text": "2. Claims summary. Novel layered filtration media arrangement reducing consumable cost.",
          "mark": "ins",
          "by": "Lawyers",
          "note": "Claim sharpening"
        },
        {
          "text": "Prior art discussion on file with IPR Team.",
          "mark": "del",
          "by": "Lawyers",
          "note": "Move to annex"
        }
      ],
      "prior": "Related know-how note filed 2024.",
      "licensing": "Municipal utilities; NGOs",
      "licensee": "To be identified",
      "publication": "Publication planned after filing",
      "status": "Under Legal Review",
      "statusLabel": "Under Legal Review",
      "pendingWith": "legal",
      "remarks": "Shrikrishna V. Kulkarni (Dean R&D) approved — with Lawyers for clearance before filing.",
      "submittedAt": "20 Feb 2026",
      "history": [
        "Submitted to the IPR Team",
        "IPR Team forwarded to the Dean for approval",
        "Shrikrishna V. Kulkarni (Dean R&D) approved — cleared to forward to Lawyers",
        "IPR Team forwarded to Lawyers"
      ],
      "commentLog": [
        {
          "by": "IPR Team",
          "role": "iprt",
          "text": "Reviewed disclosure, forwarded to Dean for approval.",
          "at": "14 Jan 2026"
        },
        {
          "by": "Shrikrishna V. Kulkarni",
          "role": "dean",
          "text": "Approved — forwarded to Lawyers for filing review.",
          "at": "21 Jan 2026"
        }
      ]
    },
    {
      "id": "seed-ipr-granted-004",
      "idfCode": "IDF/TM/2024/004",
      "filingCode": "TM-2024-034521",
      "title": "DRONA™ Wordmark",
      "type": "Trademark",
      "category": "Brand / identity",
      "trl": "—",
      "applicant": "R&C Office",
      "pi": "Anirudha Joshi",
      "piCode": "A4J7O2",
      "guide": "R&C Office — Industrial Design Centre",
      "funding": "Institute",
      "inventors": [],
      "description": "Wordmark and stylised mark for the DRONA research portal.",
      "markImage": "Mark_DRONA_Wordmark.jpg",
      "firstUseDate": "2023-10-10",
      "evidenceOfUse": "EvidenceOfUse_DRONA.pdf",
      "attachments": [
        "TM_DRONA_specimen.pdf"
      ],
      "draftBody": [
        {
          "text": "TRADEMARK — GRANTED",
          "mark": null
        },
        {
          "text": "Mark: DRONA™",
          "mark": null
        },
        {
          "text": "Class and specimen on file with IPR Team.",
          "mark": null
        }
      ],
      "prior": "—",
      "licensing": "Institute use",
      "licensee": "—",
      "publication": "Yes — already published",
      "status": "Patent Active / Granted",
      "statusLabel": "Patent Active / Granted",
      "pendingWith": null,
      "remarks": "",
      "commentLog": [
        {
          "by": "IPR Team",
          "role": "iprt",
          "text": "Filing granted — mark registered and published.",
          "at": "19 Aug 2024"
        }
      ],
      "submittedAt": "Aug 2024",
      "history": [
        "Submitted to the IPR Team",
        "Shrikrishna V. Kulkarni (Dean R&D) approved — cleared to forward to Lawyers",
        "Lawyers cleared — ready to file",
        "Filed with the patent office",
        "Recorded as granted / active"
      ]
    },
    {
      "id": "seed-ipr-idc-006",
      "idfCode": "IDF/DES/2026/006",
      "filingCode": "",
      "title": "Modular Tactile-Visual Signage Module",
      "type": "Design",
      "category": "Accessibility / Inclusive design",
      "trl": "TRL 3 — Experimental proof of concept",
      "applicant": "Arun Mascarenhas",
      "pi": "Arun Mascarenhas",
      "piCode": "P44165",
      "guide": "(P44165) Arun Mascarenhas — Industrial Design Centre",
      "funding": "MeitY grant (pending)",
      "inventors": [
        {
          "name": "Arun Mascarenhas",
          "code": "P44165",
          "desig": "Associate Professor",
          "dept": "Industrial Design Centre",
          "phone": "+91 11111 XXXXX",
          "address": "Room 118, Hostel 10, IIT Bombay, Powai, Mumbai – 400076, Maharashtra, India",
          "email": "p44165@iitb.ac.in"
        }
      ],
      "description": "A modular tactile-visual signage unit combining Braille, high-contrast iconography and audio cues for transit wayfinding.",
      "markImage": "Mark_Signage_Design.jpg",
      "attachments": [
        "Disclosure_Signage_Design.docx"
      ],
      "draftBody": [
        {
          "text": "DESIGN DISCLOSURE — DRAFT",
          "mark": null
        },
        {
          "text": "Title: Modular Tactile-Visual Signage Module",
          "mark": null
        },
        {
          "text": "Combines Braille strip, high-contrast iconography and an audio-cue trigger in one wall-mountable unit.",
          "mark": null
        }
      ],
      "prior": "None known to the inventor.",
      "licensing": "Transit authorities; accessibility NGOs",
      "licensee": "—",
      "publication": "No — filing precedes any publication",
      "status": "Under IPR Review",
      "statusLabel": "Under IPR Review",
      "pendingWith": "iprt",
      "remarks": "Submitted for initial IPR Team review.",
      "submittedAt": "23 Oct 2026",
      "history": [
        "Submitted to the IPR Team"
      ],
      "commentLog": [
        {
          "by": "Arun Mascarenhas",
          "role": "pi",
          "text": "Submitted disclosure to IPR Team.",
          "at": "11 Oct 2026"
        }
      ]
    },
    {
      "id": "seed-ipr-me-007",
      "idfCode": "IDF/PAT/2026/007",
      "filingCode": "",
      "title": "Microchannel Cold Plate Assembly for Server Racks",
      "type": "Patent",
      "category": "Thermal engineering",
      "trl": "TRL 4 — Demonstration in lab environment",
      "applicant": "Amit Agrawal",
      "pi": "Amit Agrawal",
      "piCode": "P22873",
      "guide": "(P22873) Amit Agrawal — Mechanical Engineering",
      "funding": "DST Cooling Systems Grant",
      "inventors": [
        {
          "name": "Amit Agrawal",
          "code": "P22873",
          "desig": "Professor",
          "dept": "Mechanical Engineering",
          "phone": "+91 11111 XXXXX",
          "address": "Type 5, IIT Bombay Staff Quarters, Powai, Mumbai – 400076, Maharashtra, India",
          "email": "p22873@iitb.ac.in"
        }
      ],
      "description": "A microchannel cold-plate assembly with optimised header geometry for uniform coolant distribution across server racks.",
      "attachments": [
        "Disclosure_ColdPlate_PAT.docx"
      ],
      "draftBody": [
        {
          "text": "PATENT DISCLOSURE — DRAFT",
          "mark": null
        },
        {
          "text": "Title: Microchannel Cold Plate Assembly for Server Racks",
          "mark": null
        },
        {
          "text": "1. Field. Liquid cooling for high-density electronics.",
          "mark": null
        },
        {
          "text": "2. Claims summary. Header geometry giving uniform channel-to-channel flow distribution.",
          "mark": "ins",
          "by": "IPR Team",
          "note": "Claim sharpening"
        }
      ],
      "prior": "Related lab note filed 2025.",
      "licensing": "Data-centre OEMs; thermal solution providers",
      "licensee": "To be identified",
      "publication": "Publication planned after filing",
      "status": "Pending Dean Approval",
      "statusLabel": "Pending Dean Approval",
      "pendingWith": "dean",
      "remarks": "Reviewed by IPR Team — awaiting Dean approval before Lawyers.",
      "submittedAt": "26 Sept 2026",
      "history": [
        "Submitted to the IPR Team",
        "IPR Team forwarded to the Dean for approval"
      ],
      "commentLog": [
        {
          "by": "IPR Team",
          "role": "iprt",
          "text": "Reviewed disclosure, forwarded to Dean for approval.",
          "at": "29 Jul 2026"
        }
      ]
    }
  ],
  "staff": [
    {
      "id": "seed-staff-member-jake",
      "kind": "member",
      "empCode": "30006290",
      "name": "Jake V Abraham",
      "designation": "Project Research Scientist",
      "grade": "A3",
      "department": "Industrial Design Centre",
      "project": "Smart Campus Sensor Network",
      "projectCode": "DRP/045/2026",
      "projectTitle": "Smart Campus Sensor Network",
      "pi": "Anirudha Joshi",
      "piCode": "A4J7O2",
      "hiringType": "Regular",
      "tenureRange": "10 Jun 2026 – 9 Jun 2027",
      "duration": "6 months",
      "email": "jake.abraham@iitb.ac.in",
      "salary": "₹55,000 / month",
      "status": "Active",
      "statusLabel": "Active / Joined",
      "pendingWith": null,
      "commentLog": [
        {
          "by": "Anirudha Joshi",
          "role": "pi",
          "text": "Candidate selected after interview, recommending for joining.",
          "at": "6 Jun 2026"
        },
        {
          "by": "Admin Team",
          "role": "admin",
          "text": "Documents verified, marked Active.",
          "at": "10 Jun 2026"
        }
      ],
      "history": [
        "Joined — Active"
      ],
      "leaveBalance": {
        "casualTotal": 8,
        "casualUsed": 2,
        "earnedTotal": 30,
        "earnedUsed": 1
      },
      "attendance": [
        {
          "date": "2026-09-22",
          "punchIn": null,
          "punchOut": null,
          "locationIn": null,
          "locationOut": null,
          "hours": null,
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-09-30",
          "punchIn": null,
          "punchOut": null,
          "locationIn": null,
          "locationOut": null,
          "hours": null,
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-12",
          "punchIn": "09:15 AM",
          "punchOut": "06:10 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 55m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-13",
          "punchIn": "09:20 AM",
          "punchOut": "06:25 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "9h 5m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-14",
          "punchIn": "09:05 AM",
          "punchOut": "05:50 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 45m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-15",
          "punchIn": "09:30 AM",
          "punchOut": "06:15 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 45m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-16",
          "punchIn": "09:10 AM",
          "punchOut": "05:55 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 45m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-19",
          "punchIn": "09:25 AM",
          "punchOut": "06:20 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 55m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-20",
          "punchIn": "09:00 AM",
          "punchOut": "06:00 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "9h 0m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-21",
          "punchIn": "09:18 AM",
          "punchOut": "01:30 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "4h 12m",
          "absentReason": null,
          "remarks": "Left early for a medical appointment."
        },
        {
          "date": "2026-10-22",
          "punchIn": "09:12 AM",
          "punchOut": null,
          "locationIn": "IDC Building",
          "locationOut": null,
          "hours": null,
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-23",
          "punchIn": "09:20 AM",
          "punchOut": "06:10 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 50m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-27",
          "punchIn": null,
          "punchOut": null,
          "locationIn": null,
          "locationOut": null,
          "hours": null,
          "absentReason": "On-site / Field Work",
          "remarks": "Client demo at partner lab.",
          "absentReasonStatus": "accepted"
        },
        {
          "date": "2026-10-28",
          "punchIn": null,
          "punchOut": null,
          "locationIn": null,
          "locationOut": null,
          "hours": null,
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-02",
          "punchIn": "09:12 AM",
          "punchOut": "06:05 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 53m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-03",
          "punchIn": "09:05 AM",
          "punchOut": "06:20 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "9h 15m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-26",
          "punchIn": null,
          "punchOut": null,
          "locationIn": null,
          "locationOut": null,
          "hours": null,
          "absentReason": "Work From Home",
          "remarks": "Prototyping sensor firmware from home.",
          "absentReasonStatus": "accepted"
        },
        {
          "date": "2026-11-05",
          "punchIn": "09:40 AM",
          "punchOut": null,
          "locationIn": "IDC Building",
          "locationOut": null,
          "hours": null,
          "absentReason": "Forgot to Punch In / Out",
          "remarks": "Forgot to punch out, left around 6 PM."
        },
        {
          "date": "2026-11-04",
          "punchIn": "09:05 AM",
          "punchOut": "06:20 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "9h 15m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-09",
          "punchIn": "09:12 AM",
          "punchOut": "06:05 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 53m",
          "absentReason": null,
          "remarks": ""
        }
      ],
      "leaveRequests": [
        {
          "id": "lr-jake-1",
          "from": "2026-09-14",
          "to": "2026-09-15",
          "type": "Casual Leave",
          "reason": "Family function",
          "status": "approved",
          "requestedAt": "2026-09-09",
          "decidedAt": "2026-09-10",
          "decidedBy": "Anirudha Joshi"
        },
        {
          "id": "lr-jake-2",
          "from": "2026-09-28",
          "to": "2026-09-28",
          "type": "Earned Leave",
          "reason": "Personal work",
          "status": "approved",
          "requestedAt": "2026-09-23",
          "decidedAt": "2026-09-24",
          "decidedBy": "Anirudha Joshi"
        },
        {
          "id": "lr-jake-4",
          "from": "2026-10-29",
          "to": "2026-10-29",
          "type": "Casual Leave",
          "reason": "Personal errand",
          "status": "approved",
          "requestedAt": "2026-10-24",
          "decidedAt": "2026-10-25",
          "decidedBy": "Anirudha Joshi"
        },
        {
          "id": "lr-jake-5",
          "from": "2026-11-06",
          "to": "2026-11-06",
          "type": "Earned Leave",
          "reason": "Extended weekend trip",
          "status": "pending",
          "requestedAt": "2026-11-01",
          "decidedAt": null,
          "decidedBy": null
        },
        {
          "id": "lr-jake-3",
          "from": "2026-11-19",
          "to": "2026-11-19",
          "type": "Earned Leave",
          "reason": "Personal work",
          "status": "pending",
          "requestedAt": "2026-11-09",
          "decidedAt": null,
          "decidedBy": null
        }
      ],
      "monthlyAttendance": []
    },
    {
      "id": "seed-staff-posting-regular",
      "kind": "posting",
      "empCode": "POS/A3/202608",
      "name": "Project Research Assistant (open posting)",
      "designation": "Project Research Assistant",
      "grade": "A3",
      "department": "Industrial Design Centre",
      "project": "Smart Campus Sensor Network",
      "projectCode": "DRP/045/2026",
      "projectTitle": "Smart Campus Sensor Network",
      "pi": "Anirudha Joshi",
      "piCode": "A4J7O2",
      "hiringType": "Regular",
      "guidelines": "IRCC Guidelines",
      "posts": 1,
      "duration": "12 months",
      "jobDescription": "Support sensor data pipelines and documentation for the campus network.",
      "qualification": "B.Tech / M.Tech in CS or related; 1 year preferred.",
      "remarks": "Seed Regular posting — advertisement live (no Admin gate on Publish).",
      "adText": "INDIAN INSTITUTE OF TECHNOLOGY BOMBAY\nIndustrial Research & Consultancy Centre\n\nAdvertisement for Project Staff\n\nProject: Smart Campus Sensor Network (DRP/045/2026)\nPI: Anirudha Joshi\nPost: Project Research Assistant (A3) — 1 post\nDuration: 12 months\n\nJob Description:\nSupport sensor data pipelines and documentation for the campus network.\n\nEssential / Desirable Qualifications:\nB.Tech / M.Tech in CS or related; 1 year preferred.\n\nInterested candidates may apply on or before 6 Nov 2026.",
      "status": "Advertised",
      "statusLabel": "Advertised",
      "pendingWith": null,
      "submittedAt": "14 Oct 2026",
      "history": [
        "Published as Regular — advertisement live"
      ],
      "commentLog": [
        {
          "by": "Anirudha Joshi",
          "role": "pi",
          "text": "Ad published — live for applications.",
          "at": "24 Oct 2026"
        }
      ]
    },
    {
      "id": "seed-staff-posting-adhoc",
      "kind": "posting",
      "empCode": "POS/ADH/202608",
      "name": "Adhoc — Meera Iyer (pending verification)",
      "designation": "Project Associate",
      "grade": "A2",
      "department": "Industrial Design Centre",
      "project": "Accessible Wayfinding for Metro Stations",
      "projectCode": "DRC/077/2026",
      "projectTitle": "Accessible Wayfinding for Metro Stations",
      "pi": "Anirudha Joshi",
      "piCode": "A4J7O2",
      "hiringType": "Adhoc",
      "guidelines": "IRCC Guidelines",
      "posts": 1,
      "duration": "89 Days",
      "jobDescription": "Short-term lab support for prototype testing.",
      "qualification": "B.Sc / Diploma; lab experience preferred.",
      "candidateName": "Meera Iyer",
      "committee": [
        {
          "role": "PI",
          "name": "Anirudha Joshi"
        },
        {
          "role": "Head of Department",
          "name": "Venkatesh Rajamanickam"
        },
        {
          "role": "Departmental Faculty",
          "name": "Wricha Mishra"
        },
        {
          "role": "Institute-level Faculty",
          "name": "Prof. Suresh Menon"
        }
      ],
      "committeeReport": "Committee recommends Meera Iyer for Adhoc appointment (89 days) based on interview and CV review.",
      "committeeReportFile": "Committee_Report_Meera_Iyer.pdf",
      "cvFile": "CV_Meera_Iyer.pdf",
      "remarks": "Seed Adhoc pack for Admin verification.",
      "status": "Awaiting Verification",
      "statusLabel": "Awaiting Verification",
      "pendingWith": "admin",
      "joinDate": "2026-10-29",
      "interviewDate": "2026-10-21",
      "submittedAt": "17 Oct 2026",
      "history": [
        "Adhoc candidates scheduled",
        "Committee report submitted — members accepted",
        "Joining confirmed — awaiting Admin verification"
      ],
      "commentLog": [
        {
          "by": "Anirudha Joshi",
          "role": "pi",
          "text": "Interview scheduled, committee report submitted.",
          "at": "19 Oct 2026"
        },
        {
          "by": "Anirudha Joshi",
          "role": "pi",
          "text": "Candidate confirmed joining — awaiting Admin verification.",
          "at": "27 Oct 2026"
        }
      ]
    },
    {
      "id": "seed-staff-posting-idc-210",
      "kind": "posting",
      "empCode": "POS/A2/202609",
      "name": "Project Associate (open posting)",
      "designation": "Project Associate",
      "grade": "A2",
      "department": "Industrial Design Centre",
      "project": "Inclusive Wayfinding Signage for Public Transit Hubs",
      "projectCode": "DRP/210/2026",
      "projectTitle": "Inclusive Wayfinding Signage for Public Transit Hubs",
      "pi": "Arun Mascarenhas",
      "piCode": "P44165",
      "hiringType": "Regular",
      "guidelines": "IRCC Guidelines",
      "posts": 1,
      "duration": "12 months",
      "jobDescription": "Support design research, prototyping and field testing for the transit signage project.",
      "qualification": "M.Des or equivalent; interest in accessibility/inclusive design.",
      "remarks": "Seed Regular posting — departmental (IDC) project.",
      "adText": "INDIAN INSTITUTE OF TECHNOLOGY BOMBAY\nIndustrial Research & Consultancy Centre\n\nAdvertisement for Project Staff\n\nProject: Inclusive Wayfinding Signage for Public Transit Hubs (DRP/210/2026)\nPI: Arun Mascarenhas\nPost: Project Associate (A2) — 1 post\nDuration: 12 months\n\nJob Description:\nSupport design research, prototyping and field testing for the transit signage project.\n\nEssential / Desirable Qualifications:\nM.Des or equivalent; interest in accessibility/inclusive design.\n\nInterested candidates may apply on or before 21 Nov 2026.",
      "status": "Advertised",
      "statusLabel": "Advertised",
      "pendingWith": null,
      "submittedAt": "22 Oct 2026",
      "history": [
        "Published as Regular — advertisement live"
      ],
      "commentLog": [
        {
          "by": "Arun Mascarenhas",
          "role": "pi",
          "text": "Ad published — live for applications.",
          "at": "29 Oct 2026"
        }
      ]
    },
    {
      "id": "seed-staff-member-priya",
      "kind": "member",
      "empCode": "30007412",
      "name": "Priya Nair",
      "designation": "Senior Research Fellow",
      "grade": "A3",
      "department": "Industrial Design Centre",
      "project": "Tactile Interfaces for Visually Impaired Users",
      "projectCode": "DRP/301/2024",
      "projectTitle": "Tactile Interfaces for Visually Impaired Users",
      "pi": "Anirudha Joshi",
      "piCode": "A4J7O2",
      "hiringType": "Regular",
      "tenureRange": "12 Mar 2025 – 11 Mar 2027",
      "duration": "24 months",
      "email": "priya.nair@iitb.ac.in",
      "salary": "₹42,000 / month",
      "status": "Active",
      "statusLabel": "Active / Joined",
      "pendingWith": null,
      "history": [
        "Joined — Active"
      ],
      "commentLog": [],
      "leaveBalance": {
        "casualTotal": 8,
        "casualUsed": 0,
        "earnedTotal": 30,
        "earnedUsed": 0
      },
      "attendance": [
        {
          "date": "2026-10-12",
          "punchIn": "09:17 AM",
          "punchOut": "06:03 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 46m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-13",
          "punchIn": "09:28 AM",
          "punchOut": "06:14 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 46m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-14",
          "punchIn": "09:39 AM",
          "punchOut": "06:25 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 46m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-15",
          "punchIn": "09:05 AM",
          "punchOut": "05:46 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 41m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-16",
          "punchIn": null,
          "punchOut": null,
          "locationIn": null,
          "locationOut": null,
          "hours": null,
          "absentReason": "Work From Home",
          "remarks": "Writing the user-study report.",
          "absentReasonStatus": "accepted"
        },
        {
          "date": "2026-10-19",
          "punchIn": "09:04 AM",
          "punchOut": "06:30 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "9h 26m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-20",
          "punchIn": "09:15 AM",
          "punchOut": "05:51 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 36m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-21",
          "punchIn": "09:26 AM",
          "punchOut": "06:02 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 36m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-22",
          "punchIn": "09:37 AM",
          "punchOut": "06:13 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 36m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-23",
          "punchIn": "09:03 AM",
          "punchOut": "06:24 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "9h 21m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-26",
          "punchIn": "09:36 AM",
          "punchOut": "06:07 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 31m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-27",
          "punchIn": "09:02 AM",
          "punchOut": "06:18 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "9h 16m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-28",
          "punchIn": "09:13 AM",
          "punchOut": "06:29 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "9h 16m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-29",
          "punchIn": "09:24 AM",
          "punchOut": "05:50 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 26m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-30",
          "punchIn": "09:35 AM",
          "punchOut": "06:01 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 26m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-02",
          "punchIn": "09:23 AM",
          "punchOut": "06:34 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "9h 11m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-03",
          "punchIn": "09:34 AM",
          "punchOut": "05:55 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 21m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-05",
          "punchIn": "09:11 AM",
          "punchOut": "06:17 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "9h 06m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-06",
          "punchIn": "09:22 AM",
          "punchOut": "05:55 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 21m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-04",
          "punchIn": "09:34 AM",
          "punchOut": "05:55 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 21m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-09",
          "punchIn": "09:23 AM",
          "punchOut": "06:34 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "9h 11m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-10",
          "punchIn": "09:22 AM",
          "punchOut": null,
          "locationIn": "IDC Building",
          "locationOut": null,
          "hours": null,
          "absentReason": null,
          "remarks": ""
        }
      ],
      "leaveRequests": [
        {
          "id": "lr-priya-1",
          "from": "2026-10-16",
          "to": "2026-10-16",
          "type": "WFH",
          "reason": "Writing the user-study report",
          "status": "approved",
          "requestedAt": "2026-10-14",
          "decidedAt": "2026-10-14",
          "decidedBy": "Anirudha Joshi"
        },
        {
          "id": "lr-priya-2",
          "from": "2026-11-19",
          "to": "2026-11-19",
          "type": "WFH",
          "reason": "Data analysis, no lab work that day",
          "status": "pending",
          "requestedAt": "2026-11-10",
          "decidedAt": null,
          "decidedBy": null
        }
      ],
      "monthlyAttendance": [
        {
          "month": "2026-11",
          "submittedOn": "2026-11-02",
          "status": "pending",
          "decidedAt": null,
          "decidedBy": null,
          "remarksByDate": {}
        }
      ]
    },
    {
      "id": "seed-staff-member-rohan",
      "kind": "member",
      "empCode": "30007890",
      "name": "Rohan Shah",
      "designation": "Project Associate",
      "grade": "A2",
      "department": "Industrial Design Centre",
      "project": "Ergonomic Redesign — Mahindra Assembly Line",
      "projectCode": "DRC/198/2026",
      "projectTitle": "Ergonomic Redesign — Mahindra Assembly Line",
      "pi": "Anirudha Joshi",
      "piCode": "A4J7O2",
      "hiringType": "Regular",
      "tenureRange": "10 Aug 2026 – 8 Feb 2027",
      "duration": "6 months",
      "email": "rohan.shah@iitb.ac.in",
      "salary": "₹35,000 / month",
      "status": "Active",
      "statusLabel": "Active / Joined",
      "pendingWith": null,
      "history": [
        "Joined — Active"
      ],
      "commentLog": [],
      "leaveBalance": {
        "casualTotal": 8,
        "casualUsed": 0,
        "earnedTotal": 30,
        "earnedUsed": 0
      },
      "attendance": [
        {
          "date": "2026-10-12",
          "punchIn": "09:38 AM",
          "punchOut": "06:14 PM",
          "locationIn": "Main Building",
          "locationOut": "Main Building",
          "hours": "8h 36m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-13",
          "punchIn": "09:04 AM",
          "punchOut": "06:25 PM",
          "locationIn": "Main Building",
          "locationOut": "Main Building",
          "hours": "9h 21m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-14",
          "punchIn": "09:15 AM",
          "punchOut": "05:46 PM",
          "locationIn": "Main Building",
          "locationOut": "Main Building",
          "hours": "8h 31m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-15",
          "punchIn": "09:26 AM",
          "punchOut": "05:57 PM",
          "locationIn": "Main Building",
          "locationOut": "Main Building",
          "hours": "8h 31m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-16",
          "punchIn": "09:37 AM",
          "punchOut": "06:08 PM",
          "locationIn": "Main Building",
          "locationOut": "Main Building",
          "hours": "8h 31m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-19",
          "punchIn": "09:25 AM",
          "punchOut": "05:51 PM",
          "locationIn": "Main Building",
          "locationOut": "Main Building",
          "hours": "8h 26m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-20",
          "punchIn": "09:36 AM",
          "punchOut": "06:02 PM",
          "locationIn": "Main Building",
          "locationOut": "Main Building",
          "hours": "8h 26m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-21",
          "punchIn": "09:02 AM",
          "punchOut": "06:13 PM",
          "locationIn": "Main Building",
          "locationOut": "Main Building",
          "hours": "9h 11m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-22",
          "punchIn": "09:13 AM",
          "punchOut": "06:24 PM",
          "locationIn": "Main Building",
          "locationOut": "Main Building",
          "hours": "9h 11m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-23",
          "punchIn": "09:24 AM",
          "punchOut": "05:45 PM",
          "locationIn": "Main Building",
          "locationOut": "Main Building",
          "hours": "8h 21m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-26",
          "punchIn": "09:12 AM",
          "punchOut": "06:18 PM",
          "locationIn": "Main Building",
          "locationOut": "Main Building",
          "hours": "9h 06m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-27",
          "punchIn": "09:23 AM",
          "punchOut": "06:29 PM",
          "locationIn": "Main Building",
          "locationOut": "Main Building",
          "hours": "9h 06m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-29",
          "punchIn": "09:00 AM",
          "punchOut": "06:01 PM",
          "locationIn": "Main Building",
          "locationOut": "Main Building",
          "hours": "9h 01m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-30",
          "punchIn": "09:11 AM",
          "punchOut": "06:12 PM",
          "locationIn": "Main Building",
          "locationOut": "Main Building",
          "hours": "9h 01m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-02",
          "punchIn": "09:44 AM",
          "punchOut": "05:55 PM",
          "locationIn": "Main Building",
          "locationOut": "Main Building",
          "hours": "8h 11m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-03",
          "punchIn": "09:10 AM",
          "punchOut": "06:06 PM",
          "locationIn": "Main Building",
          "locationOut": "Main Building",
          "hours": "8h 56m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-05",
          "punchIn": "09:32 AM",
          "punchOut": "06:28 PM",
          "locationIn": "Main Building",
          "locationOut": "Main Building",
          "hours": "8h 56m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-06",
          "punchIn": "09:43 AM",
          "punchOut": "06:06 PM",
          "locationIn": "Main Building",
          "locationOut": "Main Building",
          "hours": "8h 56m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-04",
          "punchIn": "09:10 AM",
          "punchOut": "06:06 PM",
          "locationIn": "Main Building",
          "locationOut": "Main Building",
          "hours": "8h 56m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-09",
          "punchIn": "09:44 AM",
          "punchOut": "05:55 PM",
          "locationIn": "Main Building",
          "locationOut": "Main Building",
          "hours": "8h 11m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-10",
          "punchIn": "09:43 AM",
          "punchOut": null,
          "locationIn": "Main Building",
          "locationOut": null,
          "hours": null,
          "absentReason": null,
          "remarks": ""
        }
      ],
      "leaveRequests": [
        {
          "id": "lr-rohan-1",
          "from": "2026-11-16",
          "to": "2026-11-18",
          "type": "Earned Leave",
          "reason": "Family function, hometown",
          "status": "pending",
          "requestedAt": "2026-11-08",
          "decidedAt": null,
          "decidedBy": null
        }
      ],
      "monthlyAttendance": [
        {
          "month": "2026-11",
          "submittedOn": "2026-11-02",
          "status": "pending",
          "decidedAt": null,
          "decidedBy": null,
          "remarksByDate": {}
        }
      ]
    },
    {
      "id": "seed-staff-member-ishita",
      "kind": "member",
      "empCode": "30008211",
      "name": "Ishita Rao",
      "designation": "Project Associate",
      "grade": "A2",
      "department": "Industrial Design Centre",
      "project": "Accessible Wayfinding for Metro Stations",
      "projectCode": "DRC/077/2026",
      "projectTitle": "Accessible Wayfinding for Metro Stations",
      "pi": "Anirudha Joshi",
      "piCode": "A4J7O2",
      "hiringType": "Regular",
      "tenureRange": "10 May 2026 – 9 Dec 2026",
      "duration": "7 months",
      "email": "ishita.rao@iitb.ac.in",
      "salary": "₹35,000 / month",
      "status": "Active",
      "statusLabel": "Active / Joined",
      "pendingWith": null,
      "history": [
        "Joined — Active"
      ],
      "commentLog": [],
      "leaveBalance": {
        "casualTotal": 8,
        "casualUsed": 0,
        "earnedTotal": 30,
        "earnedUsed": 0
      },
      "attendance": [
        {
          "date": "2026-10-12",
          "punchIn": "09:22 AM",
          "punchOut": "05:48 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 26m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-13",
          "punchIn": "09:33 AM",
          "punchOut": "05:59 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 26m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-14",
          "punchIn": "09:44 AM",
          "punchOut": "06:10 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 26m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-15",
          "punchIn": "09:10 AM",
          "punchOut": "06:21 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "9h 11m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-16",
          "punchIn": "09:21 AM",
          "punchOut": "06:32 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "9h 11m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-20",
          "punchIn": "09:20 AM",
          "punchOut": "06:26 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "9h 06m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-21",
          "punchIn": "09:31 AM",
          "punchOut": "05:47 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 16m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-22",
          "punchIn": "09:42 AM",
          "punchOut": "05:58 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 16m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-23",
          "punchIn": "09:08 AM",
          "punchOut": "06:09 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "9h 01m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-26",
          "punchIn": "09:41 AM",
          "punchOut": "05:52 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 11m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-27",
          "punchIn": "09:07 AM",
          "punchOut": "06:03 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 56m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-28",
          "punchIn": "09:18 AM",
          "punchOut": "06:14 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 56m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-29",
          "punchIn": "09:29 AM",
          "punchOut": "06:25 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 56m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-30",
          "punchIn": "09:40 AM",
          "punchOut": "05:46 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 06m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-02",
          "punchIn": "09:28 AM",
          "punchOut": "06:19 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 51m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-03",
          "punchIn": "09:39 AM",
          "punchOut": "06:30 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 51m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-05",
          "punchIn": "09:16 AM",
          "punchOut": "06:02 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 46m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-04",
          "punchIn": "09:39 AM",
          "punchOut": "06:30 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 51m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-09",
          "punchIn": "09:28 AM",
          "punchOut": "06:19 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 51m",
          "absentReason": null,
          "remarks": ""
        }
      ],
      "leaveRequests": [],
      "monthlyAttendance": []
    },
    {
      "id": "seed-staff-member-kavya",
      "kind": "member",
      "empCode": "30008340",
      "name": "Kavya Menon",
      "designation": "Project Research Assistant",
      "grade": "A2",
      "department": "Industrial Design Centre",
      "project": "Smart Campus Sensor Network",
      "projectCode": "DRP/045/2026",
      "projectTitle": "Smart Campus Sensor Network",
      "pi": "Anirudha Joshi",
      "piCode": "A4J7O2",
      "hiringType": "Regular",
      "tenureRange": "12 Apr 2026 – 11 Apr 2027",
      "duration": "12 months",
      "email": "kavya.menon@iitb.ac.in",
      "salary": "₹31,000 / month",
      "status": "Active",
      "statusLabel": "Active / Joined",
      "pendingWith": null,
      "history": [
        "Joined — Active"
      ],
      "commentLog": [],
      "leaveBalance": {
        "casualTotal": 8,
        "casualUsed": 0,
        "earnedTotal": 30,
        "earnedUsed": 0
      },
      "attendance": [
        {
          "date": "2026-10-12",
          "punchIn": "09:06 AM",
          "punchOut": "06:12 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "9h 06m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-13",
          "punchIn": "09:17 AM",
          "punchOut": "06:23 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "9h 06m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-14",
          "punchIn": "09:28 AM",
          "punchOut": "06:34 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "9h 06m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-15",
          "punchIn": "09:39 AM",
          "punchOut": "05:55 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 16m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-16",
          "punchIn": "09:05 AM",
          "punchOut": "06:06 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "9h 01m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-19",
          "punchIn": "09:38 AM",
          "punchOut": "05:49 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 11m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-20",
          "punchIn": "09:04 AM",
          "punchOut": "06:00 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 56m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-21",
          "punchIn": "09:15 AM",
          "punchOut": "06:11 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 56m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-22",
          "punchIn": "09:26 AM",
          "punchOut": "06:22 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 56m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-23",
          "punchIn": "09:37 AM",
          "punchOut": "06:33 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 56m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-26",
          "punchIn": "09:25 AM",
          "punchOut": "06:16 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 51m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-27",
          "punchIn": "09:36 AM",
          "punchOut": "06:27 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 51m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-28",
          "punchIn": "09:02 AM",
          "punchOut": "05:48 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 46m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-29",
          "punchIn": "09:13 AM",
          "punchOut": "05:59 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 46m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-30",
          "punchIn": "09:24 AM",
          "punchOut": "06:10 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 46m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-02",
          "punchIn": "09:12 AM",
          "punchOut": "05:53 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 41m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-03",
          "punchIn": "09:23 AM",
          "punchOut": "06:04 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 41m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-05",
          "punchIn": "09:00 AM",
          "punchOut": "06:26 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "9h 26m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-06",
          "punchIn": "09:11 AM",
          "punchOut": "06:04 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 41m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-04",
          "punchIn": "09:23 AM",
          "punchOut": "06:04 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 41m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-09",
          "punchIn": "09:12 AM",
          "punchOut": "05:53 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 41m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-10",
          "punchIn": "09:11 AM",
          "punchOut": null,
          "locationIn": "IDC Building",
          "locationOut": null,
          "hours": null,
          "absentReason": null,
          "remarks": ""
        }
      ],
      "leaveRequests": [
        {
          "id": "lr-kavya-1",
          "from": "2026-11-17",
          "to": "2026-11-18",
          "type": "Earned Leave",
          "reason": "Sister's wedding in Kochi",
          "status": "pending",
          "requestedAt": "2026-11-09",
          "decidedAt": null,
          "decidedBy": null
        }
      ],
      "monthlyAttendance": [
        {
          "month": "2026-11",
          "submittedOn": "2026-11-02",
          "status": "pending",
          "decidedAt": null,
          "decidedBy": null,
          "remarksByDate": {}
        }
      ]
    },
    {
      "id": "seed-staff-member-arjun",
      "kind": "member",
      "empCode": "30008356",
      "name": "Arjun Kulkarni",
      "designation": "Project Research Assistant",
      "grade": "A2",
      "department": "Industrial Design Centre",
      "project": "Accessible Wayfinding for Metro Stations",
      "projectCode": "DRC/077/2026",
      "projectTitle": "Accessible Wayfinding for Metro Stations",
      "pi": "Anirudha Joshi",
      "piCode": "A4J7O2",
      "hiringType": "Regular",
      "tenureRange": "10 Jun 2026 – 9 Dec 2026",
      "duration": "6 months",
      "email": "arjun.kulkarni@iitb.ac.in",
      "salary": "₹31,000 / month",
      "status": "Active",
      "statusLabel": "Active / Joined",
      "pendingWith": null,
      "history": [
        "Joined — Active"
      ],
      "commentLog": [],
      "leaveBalance": {
        "casualTotal": 8,
        "casualUsed": 0,
        "earnedTotal": 30,
        "earnedUsed": 0
      },
      "attendance": [
        {
          "date": "2026-10-12",
          "punchIn": "09:35 AM",
          "punchOut": "05:46 PM",
          "locationIn": "KReSIT Building",
          "locationOut": "KReSIT Building",
          "hours": "8h 11m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-13",
          "punchIn": "09:01 AM",
          "punchOut": "05:57 PM",
          "locationIn": "KReSIT Building",
          "locationOut": "KReSIT Building",
          "hours": "8h 56m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-14",
          "punchIn": "09:12 AM",
          "punchOut": "06:08 PM",
          "locationIn": "KReSIT Building",
          "locationOut": "KReSIT Building",
          "hours": "8h 56m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-15",
          "punchIn": "09:23 AM",
          "punchOut": "06:19 PM",
          "locationIn": "KReSIT Building",
          "locationOut": "KReSIT Building",
          "hours": "8h 56m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-16",
          "punchIn": "09:34 AM",
          "punchOut": "06:30 PM",
          "locationIn": "KReSIT Building",
          "locationOut": "KReSIT Building",
          "hours": "8h 56m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-19",
          "punchIn": "09:22 AM",
          "punchOut": "06:13 PM",
          "locationIn": "KReSIT Building",
          "locationOut": "KReSIT Building",
          "hours": "8h 51m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-20",
          "punchIn": "09:33 AM",
          "punchOut": "06:24 PM",
          "locationIn": "KReSIT Building",
          "locationOut": "KReSIT Building",
          "hours": "8h 51m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-21",
          "punchIn": "09:44 AM",
          "punchOut": "05:45 PM",
          "locationIn": "KReSIT Building",
          "locationOut": "KReSIT Building",
          "hours": "8h 01m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-22",
          "punchIn": "09:10 AM",
          "punchOut": "05:56 PM",
          "locationIn": "KReSIT Building",
          "locationOut": "KReSIT Building",
          "hours": "8h 46m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-23",
          "punchIn": "09:21 AM",
          "punchOut": "06:07 PM",
          "locationIn": "KReSIT Building",
          "locationOut": "KReSIT Building",
          "hours": "8h 46m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-26",
          "punchIn": "09:09 AM",
          "punchOut": "05:50 PM",
          "locationIn": "KReSIT Building",
          "locationOut": "KReSIT Building",
          "hours": "8h 41m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-27",
          "punchIn": "09:20 AM",
          "punchOut": "06:01 PM",
          "locationIn": "KReSIT Building",
          "locationOut": "KReSIT Building",
          "hours": "8h 41m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-28",
          "punchIn": "09:31 AM",
          "punchOut": "06:12 PM",
          "locationIn": "KReSIT Building",
          "locationOut": "KReSIT Building",
          "hours": "8h 41m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-29",
          "punchIn": "09:42 AM",
          "punchOut": "06:23 PM",
          "locationIn": "KReSIT Building",
          "locationOut": "KReSIT Building",
          "hours": "8h 41m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-30",
          "punchIn": "09:08 AM",
          "punchOut": "06:34 PM",
          "locationIn": "KReSIT Building",
          "locationOut": "KReSIT Building",
          "hours": "9h 26m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-02",
          "punchIn": "09:41 AM",
          "punchOut": "06:17 PM",
          "locationIn": "KReSIT Building",
          "locationOut": "KReSIT Building",
          "hours": "8h 36m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-03",
          "punchIn": "09:07 AM",
          "punchOut": "06:28 PM",
          "locationIn": "KReSIT Building",
          "locationOut": "KReSIT Building",
          "hours": "9h 21m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-05",
          "punchIn": "09:29 AM",
          "punchOut": "06:00 PM",
          "locationIn": "KReSIT Building",
          "locationOut": "KReSIT Building",
          "hours": "8h 31m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-04",
          "punchIn": "09:07 AM",
          "punchOut": "06:28 PM",
          "locationIn": "KReSIT Building",
          "locationOut": "KReSIT Building",
          "hours": "9h 21m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-09",
          "punchIn": "09:41 AM",
          "punchOut": "06:17 PM",
          "locationIn": "KReSIT Building",
          "locationOut": "KReSIT Building",
          "hours": "8h 36m",
          "absentReason": null,
          "remarks": ""
        }
      ],
      "leaveRequests": [
        {
          "id": "lr-arjun-1",
          "from": "2026-11-17",
          "to": "2026-11-18",
          "type": "Workshop",
          "reason": "IEEE workshop, IIT Delhi",
          "status": "pending",
          "requestedAt": "2026-11-10",
          "decidedAt": null,
          "decidedBy": null
        }
      ],
      "monthlyAttendance": []
    },
    {
      "id": "seed-staff-member-neha",
      "kind": "member",
      "empCode": "30008372",
      "name": "Neha Deshpande",
      "designation": "Project Research Assistant",
      "grade": "A2",
      "department": "Industrial Design Centre",
      "project": "Tactile Interfaces for Visually Impaired Users",
      "projectCode": "DRP/301/2024",
      "projectTitle": "Tactile Interfaces for Visually Impaired Users",
      "pi": "Anirudha Joshi",
      "piCode": "A4J7O2",
      "hiringType": "Regular",
      "tenureRange": "12 Mar 2026 – 11 Mar 2027",
      "duration": "12 months",
      "email": "neha.deshpande@iitb.ac.in",
      "salary": "₹31,000 / month",
      "status": "Active",
      "statusLabel": "Active / Joined",
      "pendingWith": null,
      "history": [
        "Joined — Active"
      ],
      "commentLog": [],
      "leaveBalance": {
        "casualTotal": 8,
        "casualUsed": 0,
        "earnedTotal": 30,
        "earnedUsed": 0
      },
      "attendance": [
        {
          "date": "2026-10-12",
          "punchIn": "09:19 AM",
          "punchOut": "06:10 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 51m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-13",
          "punchIn": "09:30 AM",
          "punchOut": "06:21 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 51m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-14",
          "punchIn": "09:41 AM",
          "punchOut": "06:32 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 51m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-15",
          "punchIn": "09:07 AM",
          "punchOut": "05:53 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 46m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-16",
          "punchIn": "09:18 AM",
          "punchOut": "06:04 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 46m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-19",
          "punchIn": "09:06 AM",
          "punchOut": "05:47 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 41m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-20",
          "punchIn": "09:17 AM",
          "punchOut": "05:58 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 41m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-21",
          "punchIn": "09:28 AM",
          "punchOut": "06:09 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 41m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-26",
          "punchIn": "09:38 AM",
          "punchOut": "06:14 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 36m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-27",
          "punchIn": "09:04 AM",
          "punchOut": "06:25 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "9h 21m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-28",
          "punchIn": "09:15 AM",
          "punchOut": "05:46 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 31m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-29",
          "punchIn": "09:26 AM",
          "punchOut": "05:57 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 31m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-30",
          "punchIn": "09:37 AM",
          "punchOut": "06:08 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 31m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-02",
          "punchIn": "09:25 AM",
          "punchOut": "05:51 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 26m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-03",
          "punchIn": "09:36 AM",
          "punchOut": "06:02 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 26m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-05",
          "punchIn": "09:13 AM",
          "punchOut": "06:24 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "9h 11m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-06",
          "punchIn": "09:24 AM",
          "punchOut": "06:02 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 26m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-04",
          "punchIn": "09:36 AM",
          "punchOut": "06:02 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 26m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-09",
          "punchIn": "09:25 AM",
          "punchOut": "05:51 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 26m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-10",
          "punchIn": "09:24 AM",
          "punchOut": null,
          "locationIn": "IDC Building",
          "locationOut": null,
          "hours": null,
          "absentReason": null,
          "remarks": ""
        }
      ],
      "leaveRequests": [
        {
          "id": "lr-neha-1",
          "from": "2026-10-22",
          "to": "2026-10-23",
          "type": "Casual Leave",
          "reason": "Unwell",
          "status": "approved",
          "requestedAt": "2026-10-22",
          "decidedAt": "2026-10-22",
          "decidedBy": "Auto-approved (Casual Leave)"
        },
        {
          "id": "lr-neha-2",
          "from": "2026-11-10",
          "to": "2026-11-10",
          "type": "Casual Leave",
          "reason": "Bank and passport office",
          "status": "approved",
          "requestedAt": "2026-11-03",
          "decidedAt": "2026-11-03",
          "decidedBy": "Auto-approved (Casual Leave)"
        },
        {
          "id": "lr-neha-3",
          "from": "2026-09-17",
          "to": "2026-09-18",
          "type": "Earned Leave",
          "reason": "Trip home",
          "status": "withdrawn",
          "requestedAt": "2026-09-09",
          "decidedAt": "2026-09-09",
          "decidedBy": null,
          "withdrawnAt": "2026-09-11",
          "withdrawReason": "Plans changed"
        }
      ],
      "monthlyAttendance": [
        {
          "month": "2026-11",
          "submittedOn": "2026-11-03",
          "status": "pending",
          "decidedAt": null,
          "decidedBy": null,
          "remarksByDate": {}
        }
      ]
    },
    {
      "id": "seed-staff-member-farhan",
      "kind": "member",
      "empCode": "30008395",
      "name": "Farhan Qureshi",
      "designation": "Project Research Assistant",
      "grade": "A2",
      "department": "Industrial Design Centre",
      "project": "Ergonomic Redesign — Mahindra Assembly Line",
      "projectCode": "DRC/198/2026",
      "projectTitle": "Ergonomic Redesign — Mahindra Assembly Line",
      "pi": "Anirudha Joshi",
      "piCode": "A4J7O2",
      "hiringType": "Regular",
      "tenureRange": "10 Jul 2026 – 9 Jun 2027",
      "duration": "11 months",
      "email": "farhan.qureshi@iitb.ac.in",
      "salary": "₹31,000 / month",
      "status": "Active",
      "statusLabel": "Active / Joined",
      "pendingWith": null,
      "history": [
        "Joined — Active"
      ],
      "commentLog": [],
      "leaveBalance": {
        "casualTotal": 8,
        "casualUsed": 0,
        "earnedTotal": 30,
        "earnedUsed": 0
      },
      "attendance": [
        {
          "date": "2026-10-12",
          "punchIn": "09:32 AM",
          "punchOut": "06:08 PM",
          "locationIn": "Main Building",
          "locationOut": "Main Building",
          "hours": "8h 36m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-13",
          "punchIn": "09:43 AM",
          "punchOut": "06:19 PM",
          "locationIn": "Main Building",
          "locationOut": "Main Building",
          "hours": "8h 36m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-14",
          "punchIn": "09:09 AM",
          "punchOut": "06:30 PM",
          "locationIn": "Main Building",
          "locationOut": "Main Building",
          "hours": "9h 21m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-15",
          "punchIn": "09:20 AM",
          "punchOut": "05:51 PM",
          "locationIn": "Main Building",
          "locationOut": "Main Building",
          "hours": "8h 31m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-16",
          "punchIn": "09:31 AM",
          "punchOut": "06:02 PM",
          "locationIn": "Main Building",
          "locationOut": "Main Building",
          "hours": "8h 31m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-19",
          "punchIn": "09:19 AM",
          "punchOut": "05:45 PM",
          "locationIn": "Main Building",
          "locationOut": "Main Building",
          "hours": "8h 26m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-20",
          "punchIn": "09:30 AM",
          "punchOut": "05:56 PM",
          "locationIn": "Main Building",
          "locationOut": "Main Building",
          "hours": "8h 26m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-21",
          "punchIn": null,
          "punchOut": null,
          "locationIn": null,
          "locationOut": null,
          "hours": null,
          "absentReason": "Work From Home",
          "remarks": "Fixture CAD revisions.",
          "absentReasonStatus": "accepted"
        },
        {
          "date": "2026-10-22",
          "punchIn": "09:07 AM",
          "punchOut": "06:18 PM",
          "locationIn": "Main Building",
          "locationOut": "Main Building",
          "hours": "9h 11m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-23",
          "punchIn": "09:18 AM",
          "punchOut": "06:29 PM",
          "locationIn": "Main Building",
          "locationOut": "Main Building",
          "hours": "9h 11m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-26",
          "punchIn": "09:06 AM",
          "punchOut": "06:12 PM",
          "locationIn": "Main Building",
          "locationOut": "Main Building",
          "hours": "9h 06m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-27",
          "punchIn": "09:17 AM",
          "punchOut": "06:23 PM",
          "locationIn": "Main Building",
          "locationOut": "Main Building",
          "hours": "9h 06m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-28",
          "punchIn": "09:28 AM",
          "punchOut": "06:34 PM",
          "locationIn": "Main Building",
          "locationOut": "Main Building",
          "hours": "9h 06m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-29",
          "punchIn": "09:39 AM",
          "punchOut": "05:55 PM",
          "locationIn": "Main Building",
          "locationOut": "Main Building",
          "hours": "8h 16m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-30",
          "punchIn": null,
          "punchOut": null,
          "locationIn": null,
          "locationOut": null,
          "hours": null,
          "absentReason": "On-site / Field Work",
          "remarks": "Field visit, Mahindra Chakan plant"
        },
        {
          "date": "2026-11-02",
          "punchIn": "09:38 AM",
          "punchOut": "05:49 PM",
          "locationIn": "Main Building",
          "locationOut": "Main Building",
          "hours": "8h 11m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-03",
          "punchIn": "09:20 AM",
          "punchOut": null,
          "locationIn": "Main Building",
          "locationOut": null,
          "hours": null,
          "absentReason": "Forgot to Punch In / Out",
          "remarks": "Missed punch-out, was in lab till 6"
        },
        {
          "date": "2026-11-05",
          "punchIn": "09:26 AM",
          "punchOut": "06:22 PM",
          "locationIn": "Main Building",
          "locationOut": "Main Building",
          "hours": "8h 56m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-06",
          "punchIn": "09:37 AM",
          "punchOut": null,
          "locationIn": "Main Building",
          "locationOut": null,
          "hours": null,
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-09",
          "punchIn": "09:38 AM",
          "punchOut": "05:49 PM",
          "locationIn": "Main Building",
          "locationOut": "Main Building",
          "hours": "8h 11m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-10",
          "punchIn": "09:37 AM",
          "punchOut": null,
          "locationIn": "Main Building",
          "locationOut": null,
          "hours": null,
          "absentReason": null,
          "remarks": ""
        }
      ],
      "leaveRequests": [
        {
          "id": "lr-farhan-1",
          "from": "2026-10-19",
          "to": "2026-10-19",
          "type": "WFH",
          "reason": "Fixture CAD revisions",
          "status": "rejected",
          "requestedAt": "2026-10-15",
          "decidedAt": "2026-10-16",
          "decidedBy": "Anirudha Joshi",
          "remarks": "Needed on site for the line install that day."
        },
        {
          "id": "lr-farhan-2",
          "from": "2026-10-21",
          "to": "2026-10-21",
          "type": "WFH",
          "reason": "Fixture CAD revisions",
          "status": "approved",
          "requestedAt": "2026-10-16",
          "decidedAt": "2026-10-17",
          "decidedBy": "Anirudha Joshi",
          "resubmittedFrom": "lr-farhan-1"
        }
      ],
      "monthlyAttendance": [
        {
          "month": "2026-11",
          "submittedOn": "2026-11-03",
          "status": "pending",
          "decidedAt": null,
          "decidedBy": null,
          "remarksByDate": {}
        }
      ]
    },
    {
      "id": "seed-staff-member-saptarshi",
      "kind": "member",
      "empCode": "24B2201",
      "name": "Saptarshi Das",
      "designation": "Student Intern",
      "grade": "A1",
      "department": "Industrial Design Centre",
      "project": "Smart Campus Sensor Network",
      "projectCode": "DRP/045/2026",
      "projectTitle": "Smart Campus Sensor Network",
      "pi": "Anirudha Joshi",
      "piCode": "A4J7O2",
      "hiringType": "Regular",
      "tenureRange": "10 Jul 2026 – 9 Jul 2027",
      "duration": "6 months",
      "email": "saptarshi.das@iitb.ac.in",
      "salary": "₹15,000 / month",
      "status": "Active",
      "statusLabel": "Active / Joined",
      "pendingWith": null,
      "history": [
        "Joined — Active"
      ],
      "commentLog": [],
      "leaveBalance": {
        "casualTotal": 8,
        "casualUsed": 0,
        "earnedTotal": 0,
        "earnedUsed": 0
      },
      "attendance": [
        {
          "date": "2026-10-15",
          "punchIn": "09:04 AM",
          "punchOut": "06:15 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "9h 11m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-16",
          "punchIn": "09:15 AM",
          "punchOut": "06:26 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "9h 11m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-19",
          "punchIn": "09:03 AM",
          "punchOut": "06:09 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "9h 06m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-20",
          "punchIn": "09:14 AM",
          "punchOut": "06:20 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "9h 06m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-21",
          "punchIn": null,
          "punchOut": null,
          "locationIn": null,
          "locationOut": null,
          "hours": null,
          "absentReason": "Forgot to Punch In / Out",
          "remarks": "Missed punch"
        },
        {
          "date": "2026-10-23",
          "punchIn": "09:02 AM",
          "punchOut": "06:03 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "9h 01m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-26",
          "punchIn": "09:35 AM",
          "punchOut": "05:46 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 11m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-27",
          "punchIn": "09:01 AM",
          "punchOut": "05:57 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 56m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-28",
          "punchIn": "09:12 AM",
          "punchOut": "06:08 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 56m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-29",
          "punchIn": "09:23 AM",
          "punchOut": "06:19 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 56m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-10-30",
          "punchIn": "09:34 AM",
          "punchOut": "06:30 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 56m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-02",
          "punchIn": "09:22 AM",
          "punchOut": "06:13 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 51m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-03",
          "punchIn": "09:33 AM",
          "punchOut": "06:24 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 51m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-05",
          "punchIn": "09:10 AM",
          "punchOut": "05:56 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 46m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-06",
          "punchIn": "09:21 AM",
          "punchOut": "06:24 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 51m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-04",
          "punchIn": "09:33 AM",
          "punchOut": "06:24 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 51m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-09",
          "punchIn": "09:22 AM",
          "punchOut": "06:13 PM",
          "locationIn": "IDC Building",
          "locationOut": "IDC Building",
          "hours": "8h 51m",
          "absentReason": null,
          "remarks": ""
        },
        {
          "date": "2026-11-10",
          "punchIn": "09:21 AM",
          "punchOut": null,
          "locationIn": "IDC Building",
          "locationOut": null,
          "hours": null,
          "absentReason": null,
          "remarks": ""
        }
      ],
      "leaveRequests": [
        {
          "id": "lr-sap-1",
          "from": "2026-08-17",
          "to": "2026-08-21",
          "type": "Casual Leave",
          "reason": "Semester exams",
          "status": "approved",
          "requestedAt": "2026-08-10",
          "decidedAt": "2026-08-10",
          "decidedBy": "Auto-approved (Casual Leave)"
        },
        {
          "id": "lr-sap-2",
          "from": "2026-10-12",
          "to": "2026-10-14",
          "type": "Casual Leave",
          "reason": "Medical",
          "status": "approved",
          "requestedAt": "2026-10-12",
          "decidedAt": "2026-10-12",
          "decidedBy": "Auto-approved (Casual Leave)"
        }
      ],
      "monthlyAttendance": [
        {
          "month": "2026-11",
          "submittedOn": "2026-11-03",
          "status": "pending",
          "decidedAt": null,
          "decidedBy": null,
          "remarksByDate": {}
        }
      ]
    }
  ],
  "hiringRequests": [
    {
      "id": "hire-seed-045",
      "reqNo": "HR/2026/001",
      "type": "regular",
      "projectId": "seed-proj-sponsored-045",
      "projectCode": "DRP/045/2026",
      "projectTitle": "Smart Campus Sensor Network",
      "projectLocked": false,
      "jobDescription": "Field studies and prototype testing for the project; collect and analyse user data and help run trials with partner sites.",
      "piCode": "A4J7O2",
      "pi": "Anirudha Joshi",
      "dept": "Industrial Design Centre",
      "allowances": [
        "hra",
        "da"
      ],
      "posts": [
        {
          "id": "post-seed-1",
          "grade": "A2",
          "months": 12,
          "count": 3,
          "roleDetails": "",
          "requirements": "",
          "skills": "",
          "desirable": "Python; experience running user studies",
          "eligibility": {
            "degree": "Bachelor's",
            "disciplines": [
              "Industrial Design",
              "Interaction Design"
            ],
            "marks": "60",
            "experience": "1",
            "experienceNote": "",
            "maxAge": "35"
          },
          "candidates": []
        }
      ],
      "settings": {
        "deadline": "2026-11-26",
        "docs": [
          "Degree certificates",
          "Experience letters"
        ],
        "contact": "recruitment.ircc@iitb.ac.in"
      },
      "priorApproval": "",
      "proceedReason": "MOU amendment for a third Project Associate is with the MOU team; DST confirmed the next installment for January.",
      "status": "With Admin",
      "statusLabel": "With Admin",
      "pendingWith": "admin",
      "createdBy": {
        "name": "Anirudha Joshi",
        "role": "pi",
        "code": "A4J7O2"
      },
      "createdAt": "3 Nov 2026",
      "submittedAt": "4 Nov 2026",
      "statusTrail": [
        {
          "status": "Draft",
          "at": "2026-11-03"
        },
        {
          "status": "Submitted",
          "at": "2026-11-04"
        },
        {
          "status": "With Admin",
          "at": "2026-11-05"
        }
      ],
      "shortfall": {
        "items": [
          {
            "kind": "mou",
            "text": "MOU allows 2 Project Associates, so only 2 more are possible.",
            "hold": "IRCC will send the offer letter only after the MOU allows another Project Associate."
          },
          {
            "kind": "budget",
            "text": "These posts take the salary head and the overall project balance below zero.",
            "hold": "IRCC will send the offer letter only after the salary head covers these posts."
          }
        ],
        "reason": "MOU amendment for a third Project Associate is with the MOU team; DST confirmed the next installment for January.",
        "at": "2026-11-04"
      },
      "history": [
        "Draft started — Anirudha Joshi, 3 Nov 2026",
        "Submitted to Admin — proceeded anyway — Anirudha Joshi, 4 Nov 2026",
        "Admin started preparing the advertisement — Admin Desk, 5 Nov 2026"
      ],
      "commentLog": []
    }
  ],
  "candidateProfile": {
    "fullName": "Priya Sharma",
    "email": "priya.sharma@example.com",
    "phone": "",
    "qualification": "M.Tech / M.E.",
    "experience": "",
    "cvFile": null,
    "desiredField": "Research Assistant"
  },
  "reminders": [
    {
      "id": "rem-seed-ad-candidate",
      "createdAt": "2026-10-14T10:00:00.000Z",
      "read": false,
      "forRole": "candidate",
      "staffId": "seed-staff-posting-regular",
      "title": "New posting in your field",
      "desc": "Project Research Assistant · Smart Campus Sensor Network — matches Research Assistant",
      "kind": "ad-published",
      "action": "view"
    },
    {
      "id": "rem-seed-ad-admin",
      "createdAt": "2026-10-14T10:00:00.000Z",
      "read": false,
      "forRole": "admin",
      "staffId": "seed-staff-posting-regular",
      "title": "Regular ad published",
      "desc": "Project Research Assistant · Smart Campus Sensor Network · from Anirudha Joshi",
      "kind": "staff-ad-published",
      "action": "view"
    }
  ],
  "postings": [],
  "applications": [],
  "leave": [],
  "attendance": [],
  "seedRevisionNote": "Bump seedRevision whenever seed data changes; browsers reload the store from this file once, automatically. Then regenerate js/seedData.js.",
  "unidentifiedCredits": [
    {
      "currency": "INR",
      "account": "ICICI Bank · ZBSA 4306 · IITB DBT Scheme",
      "pfmsScheme": "4306",
      "pfmsTxnId": "S062611034521",
      "utr": "",
      "reassigned": false,
      "claimedBy": null,
      "id": "cr-20264101",
      "refNo": "20264101",
      "amount": 1250000,
      "dated": "2026-11-09",
      "enteredOn": "2026-11-10",
      "sender": "Department of Biotechnology",
      "narration": "BT/PR61234/MED/32/2026 dt.20.10.2026 Rs.12,50,000/- Grant-in-Aid General (Recurring) Prof. Anirudha Joshi"
    },
    {
      "currency": "INR",
      "account": "Union Bank of India · ZBSA 4305 · IITB Vigyan Dhara Scheme",
      "pfmsScheme": "4305",
      "pfmsTxnId": "S062610987654",
      "utr": "",
      "reassigned": false,
      "claimedBy": null,
      "id": "cr-20264102",
      "refNo": "20264102",
      "amount": 800000,
      "dated": "2026-11-09",
      "enteredOn": "2026-11-10",
      "sender": "Department of Science and Technology",
      "narration": "SR/FST/ET-II/2026/0412 DTD 28.10.26 RD/0412-DST0071-001. Prof. R Kulkarni"
    },
    {
      "currency": "INR",
      "account": "State Bank of India · IIT Powai",
      "pfmsScheme": "",
      "pfmsTxnId": "",
      "utr": "HDFCR52026110700412",
      "reassigned": false,
      "claimedBy": null,
      "id": "cr-20264103",
      "refNo": "20264103",
      "amount": 104784,
      "dated": "2026-11-07",
      "enteredOn": "2026-11-09",
      "sender": "Larsen & Toubro Ltd",
      "narration": "07-11-2026 BY TRANSFER-RTGS UTR NO: HDFCR52026110700412-- LARSEN AND TOUBRO LIMITED TRANSFER FROM 4598337504411 / 4430 104784"
    },
    {
      "currency": "INR",
      "account": "State Bank of India · IIT Powai",
      "pfmsScheme": "",
      "pfmsTxnId": "",
      "utr": "UBIN0566420002811414658",
      "reassigned": false,
      "claimedBy": null,
      "id": "cr-20264104",
      "refNo": "20264104",
      "amount": 214900,
      "dated": "2026-11-07",
      "enteredOn": "2026-11-09",
      "sender": "Sunrise Instruments Pvt Ltd",
      "narration": "07-11-2026 BY TRANSFER-NEFT*UBIN0566420*002811414658*SUNRISE INSTRUMENTS PVT LTD-- TRANSFER FROM 99509044300 / 4430 214900"
    },
    {
      "currency": "INR",
      "account": "State Bank of India · IIT Powai",
      "pfmsScheme": "",
      "pfmsTxnId": "",
      "utr": "UPI/CR/124919348629",
      "reassigned": false,
      "claimedBy": null,
      "id": "cr-20264105",
      "refNo": "20264105",
      "amount": 826,
      "dated": "2026-11-06",
      "enteredOn": "2026-11-09",
      "sender": "Meera Patil",
      "narration": "06-11-2026 BY TRANSFER-UPI/CR/124919348629/MEERA PATIL/SBIN/UPI-- TRANSFER FROM 4897735162098 / 1109 826"
    },
    {
      "currency": "INR",
      "account": "State Bank of India · IIT Powai",
      "pfmsScheme": "",
      "pfmsTxnId": "",
      "utr": "IMPS/616910866824",
      "reassigned": false,
      "claimedBy": null,
      "id": "cr-20264106",
      "refNo": "20264106",
      "amount": 281632,
      "dated": "2026-11-06",
      "enteredOn": "2026-11-07",
      "sender": "Northwind Analytics LLP",
      "narration": "06-11-2026 BY TRANSFER-IMPS/616910866824/NORTHWIND ANALYTICS LLP/Trans-- TRANSFER FROM 4698318162094 / 16209 281632"
    },
    {
      "currency": "USD",
      "account": "State Bank of India · Foreign contribution account",
      "pfmsScheme": "",
      "pfmsTxnId": "",
      "utr": "SWIFT FT26309BX1182",
      "reassigned": false,
      "claimedBy": null,
      "id": "cr-20264107",
      "refNo": "20264107",
      "amount": 12000,
      "dated": "2026-11-05",
      "enteredOn": "2026-11-07",
      "sender": "Global Health Research Foundation, USA",
      "narration": "05-11-2026 BY TRANSFER-SWIFT FT26309BX1182 GLOBAL HEALTH RESEARCH FOUNDATION USD 12,000.00 RESEARCH GRANT FIRST TRANCHE"
    },
    {
      "currency": "INR",
      "account": "State Bank of India · IIT Powai",
      "pfmsScheme": "",
      "pfmsTxnId": "",
      "utr": "KKBK0000958220511",
      "reassigned": true,
      "claimedBy": null,
      "id": "cr-20264108",
      "refNo": "20264108",
      "amount": 45000,
      "dated": "2026-11-04",
      "enteredOn": "2026-11-05",
      "sender": "Kavya Biotech LLP",
      "narration": "04-11-2026 BY TRANSFER-NEFT*KKBK0000958*220511*KAVYA BIOTECH LLP-- TRANSFER FROM 5021447736281 / 10521 45000"
    },
    {
      "currency": "INR",
      "account": "State Bank of India · IIT Powai",
      "pfmsScheme": "",
      "pfmsTxnId": "",
      "utr": "SCBLR12026110400233",
      "reassigned": false,
      "claimedBy": null,
      "id": "cr-20264109",
      "refNo": "20264109",
      "amount": 2360000,
      "dated": "2026-11-04",
      "enteredOn": "2026-11-05",
      "sender": "K R Academy Trust",
      "narration": "04-11-2026 BY TRANSFER-RTGS UTR NO: SCBLR12026110400233-- K R ACADEMY TRUST TRANSFER FROM 4698335044308 / 4430 2360000"
    },
    {
      "currency": "INR",
      "account": "State Bank of India · IIT Powai",
      "pfmsScheme": "",
      "pfmsTxnId": "",
      "utr": "CMP000000014836034",
      "reassigned": false,
      "claimedBy": null,
      "id": "cr-20264110",
      "refNo": "20264110",
      "amount": 15000,
      "dated": "2026-11-03",
      "enteredOn": "2026-11-04",
      "sender": "IIT Main Account",
      "narration": "03-11-2026 BY TRANSFER-CMP IIT MAIN ACCOUNT-- CMP000000014836034 TRANSFER FROM 10725729128 IIT MAIN ACCOUNT / 99922 15000 (Honorarium for conference)"
    },
    {
      "currency": "INR",
      "account": "Union Bank of India · ZBSA 4305 · IITB Vigyan Dhara Scheme",
      "pfmsScheme": "4305",
      "pfmsTxnId": "S062610344120",
      "utr": "",
      "reassigned": false,
      "claimedBy": null,
      "id": "cr-20264111",
      "refNo": "20264111",
      "amount": 650000,
      "dated": "2026-11-03",
      "enteredOn": "2026-11-04",
      "sender": "Ministry of Electronics and IT",
      "narration": "MEITY/R&D/ESDA/2026/118 dt.15.10.2026 Rs.6,50,000/- Grant-in-Aid (Capital) Prof. S Rao"
    },
    {
      "currency": "INR",
      "account": "State Bank of India · IIT Powai",
      "pfmsScheme": "",
      "pfmsTxnId": "",
      "utr": "ICIC0000104220193",
      "reassigned": false,
      "claimedBy": null,
      "id": "cr-20264112",
      "refNo": "20264112",
      "amount": 870000,
      "dated": "2026-11-02",
      "enteredOn": "2026-11-03",
      "sender": "Mahindra & Mahindra Ltd",
      "narration": "02-11-2026 BY TRANSFER-NEFT*ICIC0000104*220193*MAHINDRA AND MAHINDRA LTD-- TRANSFER FROM 000405112233 / 4430 870000"
    },
    {
      "currency": "INR",
      "account": "State Bank of India · IIT Powai",
      "pfmsScheme": "",
      "pfmsTxnId": "",
      "utr": "ICICR52026111000218",
      "reassigned": false,
      "claimedBy": null,
      "id": "cr-20264113",
      "refNo": "20264113",
      "amount": 3186000,
      "dated": "2026-11-10",
      "enteredOn": "2026-11-10",
      "sender": "Indus Valley Textiles Ltd",
      "narration": "10-11-2026 BY TRANSFER-RTGS UTR NO: ICICR52026111000218-- INDUS VALLEY TEXTILES LTD TRANSFER FROM 3027716504118 / 3186000"
    }
  ]
}
;
