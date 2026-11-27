/**
 * Prototype V3 — clientDirectorySeed.js (Phase 2, 2026-11-11)
 * Client directory for the New Project client lookup. FICTIONAL — every name, tax number and
 * contact is invented for the prototype (at least one client per letter A–Z, plus government,
 * industry and individual variants). Government clients carry no GSTIN / TAN (the form hides them).
 * Shape: { name, kind, gstin, tan, contactName, contactDesignation, contactPhone, contactEmail }
 */
(function (global) {
  const MyIITB = (global.MyIITB = global.MyIITB || {});
  const C = (name, kind, gstin, tan, contactName, contactDesignation, contactPhone, contactEmail) =>
    ({ name, kind, gstin, tan, contactName, contactDesignation, contactPhone, contactEmail });
  const IC = 'Indian Company', MNC = 'Multi National Company', GOV = 'Government',
    II = 'Indian Individual', FI = 'Foreign Individual';

  MyIITB.CLIENT_DIRECTORY = [
    C('Aarohan Polymers Pvt Ltd', IC, '27AAKCA4821M1Z3', 'PNEA04821C', 'Ritu Menon', 'Head, R&D', '+91 98201 XXXXX', 'ritu.menon@aarohanpolymers.example'),
    C('Akira Sato', FI, '', '', 'Akira Sato', 'Independent consultant', '+81 90 4412 7781', 'akira.sato@mail.example'),
    C('Bluecrest Analytics Inc.', MNC, '27AAGCB7710Q1Z8', 'MUMB07710D', 'Daniel Ortiz', 'Director, India Partnerships', '+91 22 6155 3300', 'd.ortiz@bluecrest.example'),
    C('Coastal Grid Authority', GOV, '', '', 'S. Raghavan', 'Chief Engineer', '+91 22 2654 1180', 'ce@coastalgrid.example'),
    C('Deccan Agro Sciences Ltd', IC, '36AABCD3390K1Z1', 'HYDD03390E', 'Kavya Reddy', 'Manager, Crop Research', '+91 98490 XXXXX', 'kavya.reddy@deccanagro.example'),
    C('Elara Medical Devices GmbH', MNC, '29AAFCE5521H1Z6', 'BLRE05521A', 'Jana Fischer', 'Clinical Programs Lead', '+91 80 4718 9020', 'jana.fischer@elaramed.example'),
    C('Farida Khan', II, '', '', 'Farida Khan', 'Founder (individual sponsor)', '+91 99300 XXXXX', 'farida.khan@mail.example'),
    C('Greenridge Water Board', GOV, '', '', 'Meera Kulkarni', 'Executive Engineer', '+91 20 2553 7712', 'ee@greenridgewater.example'),
    C('Halden Robotics AS', MNC, '27AAHCH6634B1Z9', 'PNEH06634F', 'Erik Lund', 'VP Engineering', '+47 912 44 018', 'erik.lund@haldenrobotics.example'),
    C('Indus Valley Textiles Ltd', IC, '24AACCI2207L1Z4', 'AHMI02207B', 'Nikhil Shah', 'General Manager, Technology', '+91 98250 XXXXX', 'nikhil.shah@indusvalleytex.example'),
    C('Jonas Weber', FI, '', '', 'Jonas Weber', 'Visiting researcher (self-funded)', '+49 151 2277 4410', 'jonas.weber@mail.example'),
    C('Kaveri Rural Development Agency', GOV, '', '', 'R. Lakshmi', 'Project Director', '+91 80 2235 6619', 'pd@kaverirda.example'),
    C('Lumen Optics Pvt Ltd', IC, '27AADCL8812N1Z2', 'MUML08812G', 'Arjun Pillai', 'CTO', '+91 98670 XXXXX', 'arjun.pillai@lumenoptics.example'),
    C('Maya Iyer', II, '', '', 'Maya Iyer', 'Individual sponsor', '+91 98190 XXXXX', 'maya.iyer@mail.example'),
    C('Meridian Aerospace Corp.', MNC, '29AAJCM4409P1Z5', 'BLRM04409H', 'Laura Chen', 'Head, University Programs', '+91 80 6629 1145', 'laura.chen@meridianaero.example'),
    C('National Bureau of Urban Mobility', GOV, '', '', 'Anil Verma', 'Deputy Director', '+91 11 2338 4471', 'dd@nbum.example'),
    C('Orchid Pharma Labs Pvt Ltd', IC, '27AAECO1156R1Z7', 'MUMO01156J', 'Sneha Joshi', 'Associate Director, Formulation', '+91 98330 XXXXX', 'sneha.joshi@orchidpharmalabs.example'),
    C('Pranav Deshmukh', II, '', '', 'Pranav Deshmukh', 'Individual sponsor', '+91 98221 XXXXX', 'pranav.deshmukh@mail.example'),
    C('Quantix Semiconductors Pte Ltd', MNC, '29AAKCQ9023S1Z0', 'BLRQ09023K', 'Wei Ling Tan', 'Senior Manager, Design Centre', '+65 8123 4490', 'weiling.tan@quantixsemi.example'),
    C('Riverbend Foods Pvt Ltd', IC, '27AAFCR3348T1Z4', 'PNER03348L', 'Harsh Agarwal', 'Head, Quality', '+91 98900 XXXXX', 'harsh.agarwal@riverbendfoods.example'),
    C('Sahyadri Forest Research Board', GOV, '', '', 'Dr. P. Gokhale', 'Member Secretary', '+91 20 2565 0093', 'ms@sahyadriforest.example'),
    C('Sahyadri Forest Research Board — Konkan Division', GOV, '', '', 'V. Sawant', 'Divisional Officer', '+91 2352 228 114', 'konkan@sahyadriforest.example'),
    C('Tarang Energy Systems Ltd', IC, '27AAGCT5567U1Z1', 'MUMT05567M', 'Priya Nair', 'Vice President, Renewables', '+91 98200 XXXXX', 'priya.nair@tarangenergy.example'),
    C('Tarang Energy Systems Ltd — Gujarat Plant', IC, '24AAGCT5567U1Z5', 'AHMT05567N', 'Mihir Patel', 'Plant Head', '+91 98240 XXXXX', 'mihir.patel@tarangenergy.example'),
    C('Uplink Telecom Services Ltd', IC, '07AAHCU2290V1Z8', 'DELU02290P', 'Rohan Malhotra', 'Director, Network Research', '+91 98110 XXXXX', 'rohan.malhotra@uplinktelecom.example'),
    C('Vantage Mobility BV', MNC, '27AAJCV6671W1Z2', 'PNEV06671Q', 'Sofie de Vries', 'India Program Manager', '+31 6 4128 7705', 'sofie.devries@vantagemobility.example'),
    C('Western Ports Development Authority', GOV, '', '', 'Capt. K. Bhosale', 'Chief Planning Officer', '+91 22 2261 4407', 'cpo@westernports.example'),
    C('Xenith Biologics Pvt Ltd', IC, '29AAKCX1184X1Z6', 'BLRX01184R', 'Ananya Rao', 'Head, Discovery Biology', '+91 98450 XXXXX', 'ananya.rao@xenithbio.example'),
    C('Yamuna Infrastructure Corporation', GOV, '', '', 'S. K. Tyagi', 'General Manager (Projects)', '+91 11 2436 8820', 'gm.projects@yamunainfra.example'),
    C('Zephyr Climate Tech Pvt Ltd', IC, '27AALCZ7745Y1Z3', 'MUMZ07745S', 'Ishaan Kapoor', 'Co-founder & CEO', '+91 99870 XXXXX', 'ishaan@zephyrclimate.example')
  ];
})(window);
