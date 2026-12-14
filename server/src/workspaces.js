// Sheet workspaces: a CRM page per Google Sheet whose rows are not contacts (enquiries, incidents, ...).
// Each workspace is described here - fields, which sheet headers feed them, the column that identifies
// a row - and services/workspaces.js + routes/workspaces.js + the client's workspace components do the
// rest. Adding a sheet = adding an entry here and a sidebar link in client/src/lib/workspaces.js.
//
// field: { key, label, headers: [normalised sheet headers], type: 'text' | 'date' | 'number' | 'enum' | 'email' | 'phone' | 'long',
//          filter?: true (a dropdown of the values in use), inline?: true (edit in the table), options?: [...] (enum choices),
//          search?: true, sort?: true, width?: 'w-40' (table cell width), hide?: true (not a table column) }
// Headers are matched after lowercasing and removing everything but letters and digits, with any "( ... )" part
// dropped first: "DATE ( DOUBLE CLICK )" -> "date", "ENQUIRY ID (AUTO GENERATED)" -> "enquiryid".

export const WORKSPACES = [
  {
    key: 'enquiries',
    label: 'Daily Enquiries',
    description: 'Every enquiry from the Daily Enquiry Sheet: who asked, from where, for what, who handled it, what was quoted and how it ended.',
    rowLabel: 'enquiry',
    sheet: {
      url: 'https://docs.google.com/spreadsheets/d/1uJBSFyhb9R-zGwejn9wSuHHBnR6ad4CsECpUu09Tn-I/edit?gid=0#gid=0',
      // '' = the tab the link points to (gid); the DASHBOARD / INCIDENT / LEAD SOURCE tabs are left alone
      tabs: [],
    },
    // The column that identifies a row across syncs (falls back to email / name, then the row number).
    keyField: 'enquiryId',
    // A row added in the CRM without an id gets the next one ("ENQ-FD-0377"), like the sheet's auto-generated column.
    autoId: { prefix: 'ENQ-FD-', digits: 4 },
    // The main date (date range filter, default sort) and the status field (the tiles count its values).
    dateField: 'date',
    statusField: 'status',
    valueField: 'businessValue',
    defaultSort: { field: 'date', dir: 'desc' },
    fields: [
      { key: 'enquiryId', label: 'Enquiry ID', headers: ['enquiryid', 'enquiryno', 'id'], type: 'text', search: true, sort: true, width: 'w-32' },
      { key: 'date', label: 'Date', headers: ['date', 'enquirydate'], type: 'date', sort: true },
      { key: 'leadType', label: 'Lead type', headers: ['leadtype'], type: 'enum', filter: true, inline: true, options: ['NEW', 'REPEAT'] },
      { key: 'leadChannel', label: 'Channel', headers: ['leadchannel', 'channel'], type: 'enum', filter: true, inline: true, options: ['EMAIL', 'PHONE CALL', 'TEXT MESSAGE', 'WHATSAPP'] },
      { key: 'leadSource', label: 'Source', headers: ['leadsource', 'source'], type: 'enum', filter: true, inline: true, options: ['AFFILIATE', 'DIRECT', 'REFERENCE'] },
      { key: 'receivedOn', label: 'Received on', headers: ['requestreceivedfromwhichemailid', 'receivedon', 'emailid'], type: 'enum', filter: true, inline: true, options: ['RESERVATIONS', 'INFO', 'HARRY'] },
      { key: 'clientContact', label: 'Client email / phone', headers: ['clientemailidphoneno', 'clientemail', 'clientphone', 'contact'], type: 'text', search: true, inline: true, width: 'w-56' },
      { key: 'clientName', label: 'Client name', headers: ['clientname', 'client', 'name'], type: 'text', search: true, sort: true, inline: true, width: 'w-52' },
      { key: 'city', label: 'City', headers: ['city'], type: 'text', filter: true, search: true, sort: true, inline: true },
      { key: 'serviceType', label: 'Service', headers: ['servicetype', 'service'], type: 'enum', filter: true, inline: true, options: ['AIRPORT TRANSFERS', 'P2P', 'HOURLY'] },
      { key: 'travelDate', label: 'Travel date', headers: ['traveldate', 'dateoftravel'], type: 'date', sort: true },
      { key: 'pickup', label: 'Pickup', headers: ['pickupaddress', 'pickup'], type: 'text', search: true, inline: true, width: 'w-56' },
      { key: 'drop', label: 'Drop', headers: ['drop', 'dropaddress', 'dropoff'], type: 'text', search: true, inline: true, width: 'w-56' },
      { key: 'vehicle', label: 'Vehicle', headers: ['vehiclereq', 'vehicle', 'vehiclerequired'], type: 'enum', filter: true, inline: true, options: ['SEDAN', 'SUV', 'SPRINTER', 'MINI COACH', 'BUS'] },
      { key: 'leadWith', label: 'Lead with', headers: ['leadwith', 'handledby', 'agent'], type: 'enum', filter: true, inline: true, options: ['HAROON', 'ABDUL', 'RAHUL', 'GURLEEN', 'PANKAJ', 'JASLEEN', 'SUKHPREET', 'HARRY'] },
      { key: 'quotedAmount', label: 'Quoted', headers: ['quotedamount', 'quote', 'quoted'], type: 'text', search: true, inline: true, width: 'w-44' },
      { key: 'status', label: 'Status', headers: ['status'], type: 'enum', filter: true, inline: true, sort: true, options: ['RESPONSE AWAITED', 'CONVERTED', 'NOT INTERESTED'] },
      { key: 'remarks', label: 'Remarks', headers: ['remarks', 'notes', 'comments'], type: 'long', search: true, inline: true, width: 'w-80' },
      { key: 'followUpInstructions', label: 'Follow-up instructions', headers: ['followupinstructions', 'instructions'], type: 'enum', filter: true, inline: true, options: ["IT'S GETTING DELAYED", 'REACH OUT TO CLIENT', 'WAIT'] },
      { key: 'ageing', label: 'Ageing', headers: ['ageing', 'aging'], type: 'text', inline: true, width: 'w-24' },
      { key: 'followUpCount', label: 'Follow-ups', headers: ['followupcount', 'followups'], type: 'number', sort: true, inline: true, width: 'w-24' },
      { key: 'followUp1', label: 'Follow-up 1', headers: ['followupdate1', 'followup1'], type: 'date', inline: true },
      { key: 'followUp2', label: 'Follow-up 2', headers: ['followupdate2', 'followup2'], type: 'date', inline: true },
      { key: 'followUp3', label: 'Follow-up 3', headers: ['followupdate3', 'followup3'], type: 'date', inline: true },
      { key: 'followUp4', label: 'Follow-up 4', headers: ['followupdate4', 'followup4'], type: 'date', inline: true },
      { key: 'followUp5', label: 'Follow-up 5', headers: ['followupdate5', 'followup5'], type: 'date', inline: true },
      { key: 'followUp6', label: 'Follow-up 6', headers: ['followupdate6', 'followup6'], type: 'date', inline: true },
      { key: 'businessValue', label: 'Business value', headers: ['businesvalue', 'businessvalue', 'value'], type: 'number', sort: true, inline: true, width: 'w-28' },
    ],
  },
];

// ---- Vehicle violations: the "Master - 14 July 2025 Onwards" tab (the per-vehicle tabs are older, hand-laid-out copies) ----
WORKSPACES.push({
  key: 'violations',
  label: 'Vehicle Violations',
  description: 'Every ticket from the violations sheet: which vehicle and plate, what for, when, what it cost, who paid, and whether it was deducted from payroll.',
  rowLabel: 'violation',
  sheet: {
    url: 'https://docs.google.com/spreadsheets/d/1D03c-zSXESpP3nAFTJNhKa1aWzlyz94LVhjoMVRqfEc/edit?gid=755357403#gid=755357403',
    tabs: [],
  },
  keyField: 'violationNo',
  dateField: 'issueDate',
  statusField: 'status',
  valueField: 'amountDue',
  defaultSort: { field: 'issueDate', dir: 'desc' },
  fields: [
    { key: 'violationNo', label: 'Violation #', headers: ['violation', 'violationno', 'violationnumber', 'ticket', 'ticketno', 'summons'], type: 'text', search: true, sort: true, width: 'w-36' },
    { key: 'vehicle', label: 'Vehicle', headers: ['vehiclename', 'vehicle'], type: 'text', filter: true, search: true, sort: true, inline: true, width: 'w-36' },
    { key: 'plate', label: 'Plate', headers: ['platedetails', 'plate', 'platenumber', 'plateno'], type: 'text', filter: true, search: true, inline: true, width: 'w-32' },
    { key: 'description', label: 'Description', headers: ['description', 'violationdescription'], type: 'text', search: true, inline: true, width: 'w-64' },
    { key: 'issueDate', label: 'Issue date', headers: ['issuedate', 'date', 'dateofissue'], type: 'date', sort: true, inline: true },
    { key: 'amountDue', label: 'Amount due', headers: ['totalamountdue', 'amountdue', 'amount', 'fine'], type: 'number', sort: true, inline: true, width: 'w-28' },
    { key: 'paidAmount', label: 'Paid', headers: ['paymentamount', 'paid', 'amountpaid'], type: 'number', sort: true, inline: true, width: 'w-24' },
    { key: 'paidOn', label: 'Paid on', headers: ['paidon', 'paymentdate', 'datepaid'], type: 'date', inline: true },
    { key: 'paidBy', label: 'Paid by', headers: ['paidby'], type: 'enum', filter: true, inline: true, options: ['Famous Drive', 'Charan', 'Driver'] },
    { key: 'status', label: 'Status', headers: ['status'], type: 'enum', filter: true, sort: true, inline: true, options: ['Paid', 'Unpaid', 'Disputed', 'NOT TO BE PAID'] },
    { key: 'driver', label: 'Driver', headers: ['driver', 'drivername', 'chauffeur'], type: 'text', filter: true, search: true, inline: true, width: 'w-32' },
    { key: 'deducted', label: 'Deducted from payroll', headers: ['deductedfrompayroll', 'deducted', 'payroll'], type: 'enum', filter: true, inline: true, options: ['Yes', 'No', 'Not yet', 'To be deducted', 'Not to be deducted'] },
    { key: 'notes', label: 'Notes', headers: ['notes', 'remarks', 'comments'], type: 'long', search: true, inline: true, width: 'w-72' },
    { key: 'location', label: 'Location', headers: ['location', 'place'], type: 'text', search: true, inline: true, width: 'w-64' },
  ],
});

// ---- Fleet register: the "Vehicle" tab (plates, documents, expiries, EZ Pass, service dates) ----
WORKSPACES.push({
  key: 'vehicles',
  label: 'Vehicles',
  description: "The fleet register: each vehicle's plate and VIN, registration / insurance / inspection expiries, EZ Pass, battery and oil-change history.",
  rowLabel: 'vehicle',
  sheet: {
    url: 'https://docs.google.com/spreadsheets/d/17Gbl7kLCW9XGGfTNNsso1eLfeCP8pCAWDfTZJ7zjkdk/edit?gid=0#gid=0',
    tabs: [],
  },
  keyField: 'plate',
  // a line without a vehicle name (the sheet's "All TLC vehicles…" footnote in the plate column) is not a vehicle
  requires: ['vehicle'],
  dateField: 'insuranceExp',
  statusField: 'plateState',
  valueField: '',
  defaultSort: { field: 'vehicle', dir: 'asc' },
  // The fleet order the team uses: Sprinters, then SUVs, then the S-Class / sedans (anything else last).
  rankBy: { field: 'vehicle', groups: ['sprinter|van', 'suv|suburban|yukon|escalade|tahoe|navigator', 's ?class|sclass|sedan|tesla|mercedes|bmw'] },
  fields: [
    { key: 'vehicle', label: 'Vehicle', headers: ['vehicle', 'vehiclename', 'name'], type: 'text', search: true, sort: true, inline: true, width: 'w-44' },
    { key: 'plate', label: 'Plate', headers: ['platenumber', 'plate', 'plateno', 'platedetails'], type: 'text', search: true, sort: true, inline: true, width: 'w-32' },
    { key: 'plateState', label: 'Plate state', headers: ['platestate', 'state'], type: 'enum', filter: true, inline: true, options: ['NY', 'NJ', 'PA', 'CT'] },
    { key: 'vin', label: 'VIN', headers: ['vinnumber', 'vin'], type: 'text', search: true, inline: true, width: 'w-48' },
    { key: 'registrationExp', label: 'Registration exp.', headers: ['registrationexp', 'resistrationexp', 'registrationexpiry', 'registration'], type: 'date', sort: true, inline: true },
    { key: 'insuranceExp', label: 'Insurance exp.', headers: ['insuranceexp', 'insuranceexpiry', 'insurance'], type: 'date', sort: true, inline: true },
    { key: 'inspectionDone', label: 'Inspection done', headers: ['stateinspectiondone', 'inspectiondone'], type: 'date', inline: true },
    { key: 'inspectionExp', label: 'Inspection exp.', headers: ['stateinspectionexp', 'inspectionexp', 'stateinspection'], type: 'date', sort: true, inline: true },
    { key: 'diamondStickerExp', label: 'Diamond sticker exp.', headers: ['diamondstickerexp', 'diamondsticker'], type: 'date', inline: true },
    { key: 'ezPass', label: 'EZ Pass', headers: ['ezpassno', 'ezpass'], type: 'text', inline: true, width: 'w-40' },
    { key: 'photos', label: 'Photos', headers: ['photolinks', 'photos'], type: 'text', inline: true, width: 'w-44' },
    { key: 'documents', label: 'Documents', headers: ['vehicledocuments', 'documents'], type: 'text', inline: true, width: 'w-48' },
    { key: 'battery1', label: 'Battery changed', headers: ['batterychanged', 'battery'], type: 'date', inline: true },
    { key: 'battery2', label: 'Battery changed (2)', headers: ['batterychanged2'], type: 'date', inline: true },
    { key: 'oilChange1', label: 'Oil change', headers: ['dateofoilchange', 'oilchange'], type: 'date', inline: true },
    { key: 'miles1', label: 'Miles', headers: ['miles', 'mileage'], type: 'number', inline: true, width: 'w-24' },
    { key: 'oilChange2', label: 'Oil change (2)', headers: ['dateofoilchange2', 'oilchange2'], type: 'date', inline: true },
    { key: 'miles2', label: 'Miles (2)', headers: ['miles2'], type: 'number', inline: true, width: 'w-24' },
    { key: 'oilChange3', label: 'Oil change (3)', headers: ['dateofoilchange3', 'oilchange3'], type: 'date', inline: true },
    { key: 'miles3', label: 'Miles (3)', headers: ['miles3'], type: 'number', inline: true, width: 'w-24' },
    // the sheet keeps free-text service notes in an unnamed column after the mileage
    { key: 'notes', label: 'Notes', headers: ['notes', 'remarks', 'servicenotes', 'columnu'], type: 'long', search: true, inline: true, width: 'w-80' },
  ],
});

// ---- Client reach-out: the "LA Client Accounts" tab of "Client REACH OUT DATA by Rahul" (the other tabs are short scratch lists) ----
WORKSPACES.push({
  key: 'reachout',
  label: 'Client Reach Out',
  // the edit / delete buttons as the first table column
  actionsFirst: true,
  // columns can be resized by dragging the header edge (widths remembered per browser)
  resizable: true,
  // status changes are logged per person for "My dashboard" (models/WorkspaceEvent.js); nameFields label them
  activity: true,
  nameFields: ['firstName', 'lastName'],
  description: 'Client accounts to reach out to: who they are, how to contact them, the account details and notes, and where each outreach stands.',
  rowLabel: 'client',
  // a client deleted here stays deleted: the sync skips that sheet row from then on
  keepDeleted: true,
  sheet: {
    url: 'https://docs.google.com/spreadsheets/d/1zrXQHIhUwHiKyLQMaQ4H2uei67Ov3k7r2wSRyI6cVB4/edit?gid=546361126#gid=546361126',
    // named, so the sync always reads these four (a failed lookup of the link's tab used to switch between one and all)
    tabs: ['LA Client Accounts', 'Reach out 2026', 'Client to reach out', 'Affiliate to reach out.'],
  },
  keyField: 'accountNo',
  dateField: 'statusDate',
  statusField: 'status',
  // changing the status in the CRM stamps today's date here (unless the edit sets it too)
  statusDateField: 'statusDate',
  valueField: '',
  defaultSort: { field: 'lastName', dir: 'asc' },
  fields: [
    // how the client was reached; set in the CRM (the sheet has no such column), recorded with each status change
    { key: 'reachType', label: 'Reach-out type', headers: ['reachouttype', 'reachtype', 'contactmethod'], type: 'enum', filter: true, inline: true, options: ['Call', 'Email', 'Text'], width: 'w-28' },
    // options keep the sheet's spelling ("Not Inerested") so existing rows still match
    { key: 'status', label: 'Status', headers: ['status'], type: 'enum', filter: true, sort: true, inline: true, width: 'w-44', options: ['Contact/No Response', 'Interested', 'Booked', "Don't Have Ride", 'Not Inerested', 'No Contact details'] },
    { key: 'statusDate', label: 'Status date', headers: ['statusdate'], type: 'date', sort: true, inline: true },
    // from the Last_Activity_Passengers export, merged in by email / phone (the sheet has no such column yet)
    { key: 'lastActivity', label: 'Last activity', headers: ['lastactivity'], type: 'date', sort: true, inline: true },
    { key: 'accountNo', label: 'Account #', headers: ['accountno', 'accountnumber', 'account'], type: 'text', search: true, sort: true, width: 'w-24' },
    { key: 'firstName', label: 'First name', headers: ['firstname'], type: 'text', search: true, sort: true, inline: true, width: 'w-32' },
    { key: 'lastName', label: 'Last name', headers: ['lastname'], type: 'text', search: true, sort: true, inline: true, width: 'w-32' },
    { key: 'phone', label: 'Cell phone', headers: ['cellularphone', 'cellphone', 'mobile', 'phone'], type: 'phone', search: true, inline: true, width: 'w-36' },
    { key: 'company', label: 'Company', headers: ['companyname', 'company'], type: 'text', filter: true, search: true, sort: true, inline: true, width: 'w-48' },
    { key: 'email', label: 'Email', headers: ['emailaddresses', 'emailaddress', 'email'], type: 'email', search: true, inline: true, width: 'w-56' },
    { key: 'accountType', label: 'Account type', headers: ['accounttype'], type: 'text', filter: true, inline: true, width: 'w-28' },
    { key: 'city', label: 'City', headers: ['city'], type: 'text', filter: true, search: true, sort: true, inline: true },
    { key: 'state', label: 'State', headers: ['state'], type: 'text', filter: true, inline: true, width: 'w-20' },
    { key: 'zip', label: 'Zip', headers: ['zip', 'zipcode'], type: 'text', inline: true, width: 'w-20' },
    { key: 'officePhone', label: 'Office phone', headers: ['officephone'], type: 'phone', inline: true, width: 'w-36' },
    { key: 'homePhone', label: 'Home phone', headers: ['homephone'], type: 'phone', inline: true, width: 'w-36' },
    { key: 'accountStatus', label: 'Account status', headers: ['accountstatus'], type: 'text', filter: true, inline: true, width: 'w-28' },
    { key: 'accountTerms', label: 'Terms', headers: ['accountterms'], type: 'text', filter: true, inline: true, width: 'w-20' },
    { key: 'internalNotes', label: 'Internal notes', headers: ['internalprivatenotes', 'internalnotes', 'notes'], type: 'long', search: true, inline: true, width: 'w-72' },
    { key: 'tripNotes', label: 'Preferences / trip notes', headers: ['preferencestripnotes', 'tripnotes', 'preferences'], type: 'long', search: true, inline: true, width: 'w-72' },
    { key: 'country', label: 'Country', headers: ['country'], type: 'text', filter: true, inline: true, width: 'w-20' },
  ],
});

// ---- Reservations: Limo Anywhere "Reservations By Customer Summary" exports, one tab per year ----
// No linked sheet: rows come from the exported files (server/scripts/import-reservations.js), keyed by Conf#.
WORKSPACES.push({
  key: 'reservations',
  label: 'Reservations',
  actionsFirst: true,
  resizable: true,
  activity: true,
  nameFields: ['passenger'],
  description: 'Every trip from the Limo Anywhere reservation exports, one tab per year: pickup, passenger, company, routing, driver and car, status, payment and trip total.',
  rowLabel: 'trip',
  sheet: null,
  // the tabs are years ("2026", "2025", ...)
  tabLabel: 'Year',
  keyField: 'confNo',
  dateField: 'puDate',
  statusField: 'status',
  valueField: 'tripTotal',
  defaultSort: { field: 'puDate', dir: 'desc' },
  // "Merge duplicates": one row per passenger (paxKey = the name; the export's email is often the booker's), with
  // trip count, total, first and last trip
  groupBy: { field: 'paxKey', label: 'passenger', show: ['passenger', 'passengerEmail', 'company', 'accountNo'] },
  fields: [
    { key: 'confNo', label: 'Conf #', headers: ['conf', 'confno', 'confirmation'], type: 'text', search: true, sort: true, width: 'w-24' },
    { key: 'puDate', label: 'Pickup date', headers: ['pudate', 'pickupdate'], type: 'date', sort: true },
    { key: 'puTime', label: 'Time', headers: ['putime', 'pickuptime'], type: 'text', width: 'w-24' },
    // the export's first + last name, joined by the import
    { key: 'passenger', label: 'Passenger', headers: ['passenger', 'passengername'], type: 'text', search: true, sort: true, inline: true, width: 'w-44' },
    { key: 'passengerEmail', label: 'Email', headers: ['passengeremail', 'email'], type: 'email', search: true, inline: true, width: 'w-56' },
    { key: 'company', label: 'Company', headers: ['company', 'companyname'], type: 'text', filter: true, search: true, sort: true, inline: true, width: 'w-44' },
    { key: 'accountNo', label: 'Account #', headers: ['account', 'accountno'], type: 'text', search: true, width: 'w-24' },
    { key: 'bookingContact', label: 'Booked by', headers: ['bookingcontact'], type: 'text', search: true, width: 'w-36' },
    { key: 'type', label: 'Type', headers: ['type'], type: 'enum', filter: true, options: ['INH', 'FIN', 'FOT'], width: 'w-20' },
    { key: 'serviceType', label: 'Service', headers: ['servicetype'], type: 'text', filter: true, width: 'w-36' },
    { key: 'vehicleType', label: 'Vehicle', headers: ['vehicletype'], type: 'text', filter: true, width: 'w-32' },
    { key: 'car', label: 'Car', headers: ['car'], type: 'text', search: true, width: 'w-44' },
    { key: 'driver', label: 'Driver', headers: ['driver'], type: 'text', filter: true, search: true, width: 'w-36' },
    { key: 'routing', label: 'Routing', headers: ['routingdetails', 'routing'], type: 'long', search: true, width: 'w-80' },
    { key: 'pax', label: 'Pax', headers: ['pax', 'paxno'], type: 'number', width: 'w-16' },
    { key: 'status', label: 'Status', headers: ['status'], type: 'enum', filter: true, sort: true, inline: true, options: ['Drop', 'Confirmed', 'Pending', 'Offered', 'Unassigned', 'On location', 'No Show', 'Late Cancel', 'Cancelled', 'Cancelled by Affiliate'], width: 'w-32' },
    { key: 'pmtStatus', label: 'Payment', headers: ['pmtstatus', 'paymentstatus'], type: 'enum', filter: true, inline: true, options: ['PAID', 'BILLED', 'UNPAID'], width: 'w-24' },
    { key: 'tripTotal', label: 'Trip total', headers: ['triptotal', 'total'], type: 'number', sort: true, width: 'w-24' },
    { key: 'paxKey', label: 'Passenger key', headers: [], type: 'text', hide: true },
  ],
});

// ---- BMC price checks: BookMyCar website price checks ("BookMyCar price checks with phone <date>.csv" exports) ----
// No linked sheet: rows come from the exports (server/scripts/import-price-checks.js), keyed by Ref.
WORKSPACES.push({
  key: 'pricechecks',
  label: 'BMC Price Checks',
  actionsFirst: true,
  resizable: true,
  activity: true,
  nameFields: ['ref'],
  description: 'Every price check on the BookMyCar website: who checked (phone / email), the trip, the prices shown, whether they booked, and where the follow-up stands.',
  rowLabel: 'price check',
  sheet: null,
  keyField: 'ref',
  dateField: 'checkDate',
  statusField: 'followUp',
  valueField: 'paid',
  defaultSort: { field: 'checkDate', dir: 'desc', then: 'checkTime' }, // newest price check first
  // once the ride date has passed (NY calendar day) the price check drops off the page
  expireField: 'rideDate',
  // a price check deleted on the page stays deleted: the import scripts skip its Ref
  keepDeleted: true,
  fields: [
    { key: 'ref', label: 'Ref', headers: ['ref'], type: 'text', search: true, sort: true, width: 'w-28' },
    // phone first, right beside the follow-up status the caller changes
    { key: 'phone', label: 'Phone', headers: ['phone'], type: 'phone', filter: 'has', search: true, inline: true, width: 'w-40' },
    // set in the CRM; the import starts a price check at New (Booked when it was booked)
    { key: 'followUp', label: 'Follow-up', headers: ['followup'], type: 'enum', filter: true, sort: true, inline: true, options: ['New', 'Contacted', 'No answer', 'Wrong number', 'Not interested', 'Booked'], width: 'w-36' },
    // calls made to this person: the row's Call button adds one (POST /api/workspaces/:key/:id/call), which also
    // counts as a call for whoever pressed it on My dashboard and the daily report
    { key: 'calls', label: 'Calls', headers: ['calls'], type: 'number', sort: true, counter: true, width: 'w-28' },
    // the team's note on this price check - next to the follow-up so it is easy to add (click the cell)
    { key: 'note', label: 'Note', headers: ['note', 'notes'], type: 'long', search: true, inline: true, width: 'w-72' },
    // the BookMyCar promo code this person claimed (scripts/import-promo-claims.js); empty = not from a promo
    { key: 'promo', label: 'Promo code', headers: ['promocode'], type: 'text', filter: 'has', search: true, width: 'w-32' },
    // set in the CRM: the discount the team offers this person, typed as a percent or an amount ("10%", "$25");
    // setting it marks the row edited, so imports leave it alone
    { key: 'discount', label: 'Discount', headers: ['discount'], type: 'text', filter: true, sort: true, inline: true, placeholder: '10% or $25', width: 'w-28' },
    { key: 'checkDate', label: 'Checked on', headers: ['pricecheck', 'pricecheckday', 'checkedon'], type: 'date', sort: true },
    { key: 'checkTime', label: 'Time (NY)', headers: ['checktime', 'pricechecktime'], type: 'text', width: 'w-20' },
    { key: 'email', label: 'Email', headers: ['email'], type: 'email', filter: 'has', search: true, inline: true, width: 'w-56' },
    { key: 'trip', label: 'Trip', headers: ['trip'], type: 'text', filter: true, width: 'w-24' },
    { key: 'pickup', label: 'Pickup', headers: ['pickup'], type: 'text', search: true, width: 'w-64' },
    { key: 'dropoff', label: 'Drop-off', headers: ['dropoff'], type: 'text', search: true, width: 'w-64' },
    { key: 'rideDate', label: 'Ride date', headers: ['ridedate', 'traveldate'], type: 'date', sort: true },
    { key: 'rideTime', label: 'Ride time', headers: ['ridetime', 'pickuptime'], type: 'text', width: 'w-20' },
    { key: 'returnDate', label: 'Return date', headers: ['returndate'], type: 'date', sort: true },
    { key: 'carPicked', label: 'Car picked', headers: ['carpicked'], type: 'text', filter: true, width: 'w-32' },
    { key: 'prices', label: 'Prices shown', headers: ['pricesshown'], type: 'text', search: true, width: 'w-72' },
    { key: 'booked', label: 'Booked?', headers: ['booked'], type: 'enum', filter: true, sort: true, options: ['Yes', 'No'], width: 'w-20' },
    { key: 'bookingNo', label: 'Booking no.', headers: ['bookingno'], type: 'text', search: true, width: 'w-28' },
    { key: 'bookedAs', label: 'Booked as', headers: ['bookedas'], type: 'text', width: 'w-32' },
    { key: 'bookedAt', label: 'Booked at (NY)', headers: ['bookedat'], type: 'text', width: 'w-36' },
    { key: 'paid', label: 'Paid ($)', headers: ['paid'], type: 'number', sort: true, width: 'w-24' },
    { key: 'bookingStatus', label: 'Booking status', headers: ['bookingstatus'], type: 'text', filter: true, width: 'w-32' },
  ],
});

export const WORKSPACE_MAP =Object.fromEntries(WORKSPACES.map((w) => [w.key, w]));
export const getWorkspace = (key) => WORKSPACE_MAP[key] || null;

/** What the web app needs to render a workspace (everything but the sheet link, which the meta endpoint carries). */
export const publicWorkspace = (w) => ({
  key: w.key,
  label: w.label,
  description: w.description,
  rowLabel: w.rowLabel,
  keyField: w.keyField,
  dateField: w.dateField,
  statusField: w.statusField,
  valueField: w.valueField || '',
  defaultSort: w.defaultSort,
  rankBy: w.rankBy ? { field: w.rankBy.field, groups: w.rankBy.groups.length } : null,
  hasSheet: Boolean(w.sheet),
  tabLabel: w.tabLabel || 'Tab',
  actionsFirst: Boolean(w.actionsFirst),
  resizable: Boolean(w.resizable),
  groupBy: w.groupBy || null,
  fields: w.fields.map(({ headers, ...f }) => f),
});

/** 0-based group of a row in the workspace's `rankBy` order (groups.length when nothing matches, or no order). */
export function rankOf(ws, values) {
  if (!ws.rankBy) return 0;
  const v = String(values?.[ws.rankBy.field] || '');
  const i = ws.rankBy.groups.findIndex((g) => new RegExp(g, 'i').test(v));
  return i === -1 ? ws.rankBy.groups.length : i;
}
