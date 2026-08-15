require('dotenv').config();

const mongoose = require('mongoose');

const User = require('./models/User');
const Exam = require('./models/Exam');
const Question = require('./models/Question');


// =========================================
// CONFIGURATION
// =========================================

const EXAMINER_EMAIL =
  'nijamgouri60@gmail.com';

const EXISTING_EXAM_TITLE =
  'Data Structures - Unit Test 1';

const NEW_EXAM_DURATION_MINUTES = 20;


// =========================================
// QUESTION HELPER
// =========================================

function q(
  questionText,
  optionA,
  optionB,
  optionC,
  optionD,
  correctOption
) {

  return {

    questionText,

    optionA,

    optionB,

    optionC,

    optionD,

    correctOption,

    marks: 4

  };

}


// =========================================
// ADDITIONAL QUESTIONS FOR EXISTING EXAM
// =========================================

const existingExamAdditions = [

  q(
    'Which data structure is used to implement recursion?',
    'Queue',
    'Stack',
    'Heap',
    'Graph',
    'B'
  ),

  q(
    'What is the worst-case time complexity of inserting an element at the beginning of an array?',
    'O(1)',
    'O(log n)',
    'O(n)',
    'O(n log n)',
    'C'
  ),

  q(
    'Which traversal of a binary search tree produces keys in sorted order?',
    'Preorder',
    'Postorder',
    'Inorder',
    'Level order',
    'C'
  ),

  q(
    'What is the maximum number of children of a node in a binary tree?',
    '1',
    '2',
    '3',
    'Unlimited',
    'B'
  ),

  q(
    'Which data structure is normally used for Breadth First Search?',
    'Stack',
    'Queue',
    'Heap',
    'Hash table',
    'B'
  ),

  q(
    'Which data structure is normally used for Depth First Search?',
    'Queue',
    'Stack',
    'Heap',
    'Priority queue',
    'B'
  ),

  q(
    'What is the average search complexity of a hash table with a good hash function?',
    'O(1)',
    'O(log n)',
    'O(n)',
    'O(n log n)',
    'A'
  )

];


// =========================================
// EXAM 1
// GATE MATHEMATICS + APTITUDE
// 12 QUESTIONS
// =========================================

const gateExam = {

  title:
    'GATE Mathematics + Aptitude',

  description:
    'GATE-style Engineering Mathematics and General Aptitude practice.',

  questions: [

    q(
      'If x + 1/x = 5, what is x² + 1/x²?',
      '21',
      '23',
      '25',
      '27',
      'B'
    ),

    q(
      'The derivative of x² sin x is:',
      '2x cos x',
      'x² cos x',
      '2x sin x + x² cos x',
      '2x sin x',
      'C'
    ),

    q(
      'The probability of getting exactly two heads in three fair coin tosses is:',
      '1/8',
      '1/4',
      '3/8',
      '1/2',
      'C'
    ),

    q(
      'The determinant of [[2,1],[3,4]] is:',
      '5',
      '8',
      '11',
      '14',
      'A'
    ),

    q(
      'The sequence 1, 1/2, 1/3, 1/4, ... is:',
      'Divergent',
      'Convergent',
      'Oscillatory',
      'Periodic',
      'B'
    ),

    q(
      'If A is a 3 × 3 identity matrix, then det(A) is:',
      '0',
      '1',
      '3',
      '9',
      'B'
    ),

    q(
      'A train travels 60 km in 45 minutes. Its average speed is:',
      '60 km/h',
      '75 km/h',
      '80 km/h',
      '90 km/h',
      'C'
    ),

    q(
      'If 20% of a number is 36, the number is:',
      '120',
      '150',
      '180',
      '200',
      'C'
    ),

    q(
      'The next number in the series 2, 6, 12, 20, 30, ... is:',
      '36',
      '40',
      '42',
      '44',
      'C'
    ),

    q(
      'If all engineers are graduates and some graduates are programmers, which conclusion is definitely true?',
      'All engineers are programmers',
      'Some engineers are programmers',
      'All engineers are graduates',
      'No graduate is an engineer',
      'C'
    ),

    q(
      'The integral of 1/x dx is:',
      'x²/2 + C',
      'ln|x| + C',
      '1/x² + C',
      'e^x + C',
      'B'
    ),

    q(
      'For independent events A and B, P(A ∩ B) equals:',
      'P(A)+P(B)',
      'P(A)-P(B)',
      'P(A)P(B)',
      'P(A)/P(B)',
      'C'
    )

  ]

};


// =========================================
// EXAM 2
// OOPS
// 13 QUESTIONS
// =========================================

const oopsExam = {

  title:
    'Object Oriented Programming',

  description:
    'Core OOP concepts, inheritance, polymorphism, abstraction and design principles.',

  questions: [

    q(
      'Which OOP principle bundles data and methods together?',
      'Inheritance',
      'Encapsulation',
      'Polymorphism',
      'Recursion',
      'B'
    ),

    q(
      'Which concept allows the same interface to represent different implementations?',
      'Polymorphism',
      'Compilation',
      'Tokenization',
      'Serialization',
      'A'
    ),

    q(
      'A class from which another class derives is called the:',
      'Derived class',
      'Base class',
      'Friend class',
      'Nested class',
      'B'
    ),

    q(
      'Which feature allows a subclass to provide a specific implementation of a method defined in its parent?',
      'Overloading',
      'Overriding',
      'Hiding',
      'Casting',
      'B'
    ),

    q(
      'Compile-time polymorphism in C++ is commonly achieved using:',
      'Method overloading',
      'Virtual functions only',
      'Dynamic casting',
      'Garbage collection',
      'A'
    ),

    q(
      'A constructor is primarily used to:',
      'Destroy objects',
      'Initialize objects',
      'Hide methods',
      'Allocate CPU time',
      'B'
    ),

    q(
      'Which C++ keyword is used to enable dynamic dispatch through a base-class pointer?',
      'static',
      'virtual',
      'friend',
      'mutable',
      'B'
    ),

    q(
      'Which relationship represents a strong whole-part relationship where the part normally cannot exist independently?',
      'Association',
      'Aggregation',
      'Composition',
      'Inheritance',
      'C'
    ),

    q(
      'An abstract class can contain:',
      'Only data members',
      'Only constructors',
      'Abstract and concrete methods',
      'Only static methods',
      'C'
    ),

    q(
      'Which access specifier makes a class member accessible from anywhere the object is visible?',
      'private',
      'protected',
      'public',
      'internal',
      'C'
    ),

    q(
      'What is method overloading?',
      'Same method name with different parameter lists',
      'Replacing a parent method at runtime',
      'Deleting a method',
      'Calling a method recursively',
      'A'
    ),

    q(
      'Which SOLID principle says a class should have one reason to change?',
      'Open/Closed',
      'Single Responsibility',
      'Liskov Substitution',
      'Dependency Inversion',
      'B'
    ),

    q(
      'In Java, which keyword prevents a class from being inherited?',
      'static',
      'sealed',
      'final',
      'const',
      'C'
    )

  ]

};


// =========================================
// EXAM 3
// OPERATING SYSTEMS
// 14 QUESTIONS
// =========================================

const osExam = {

  title:
    'Operating Systems',

  description:
    'Processes, threads, scheduling, synchronization, memory management and file systems.',

  questions: [

    q(
      'A process is best described as:',
      'A program stored on disk',
      'A program in execution',
      'A CPU register',
      'A compiler directive',
      'B'
    ),

    q(
      'Which scheduling algorithm can cause starvation of low-priority processes?',
      'FCFS',
      'Priority scheduling',
      'Round Robin',
      'FIFO paging',
      'B'
    ),

    q(
      'Round Robin scheduling is mainly designed for:',
      'Batch processing only',
      'Time-sharing systems',
      'Deadlock detection',
      'Disk formatting',
      'B'
    ),

    q(
      'Which data structure is commonly used to implement a ready queue?',
      'Queue',
      'Stack',
      'Tree',
      'Graph',
      'A'
    ),

    q(
      'A context switch occurs when the OS:',
      'Changes from one process/thread to another',
      'Deletes the kernel',
      'Formats memory',
      'Compiles a program',
      'A'
    ),

    q(
      'Which condition is NOT one of the four Coffman conditions for deadlock?',
      'Mutual exclusion',
      'Hold and wait',
      'Preemption always allowed',
      'Circular wait',
      'C'
    ),

    q(
      'Virtual memory allows a process to:',
      'Use more logical memory than physical RAM',
      'Disable the MMU',
      'Avoid all page faults',
      'Run without an address space',
      'A'
    ),

    q(
      'A page fault occurs when:',
      'A page is not currently in physical memory',
      'The CPU cache is full',
      'A process terminates',
      'A disk sector is encrypted',
      'A'
    ),

    q(
      'Which page replacement algorithm can suffer from Belady’s anomaly?',
      'FIFO',
      'LRU',
      'Optimal',
      'MRU',
      'A'
    ),

    q(
      'A semaphore is primarily used for:',
      'Process synchronization',
      'File compression',
      'CPU overclocking',
      'Address translation only',
      'A'
    ),

    q(
      'Which system call is typically associated with creating a new process in Unix-like systems?',
      'fork',
      'printf',
      'malloc',
      'strlen',
      'A'
    ),

    q(
      'Thrashing occurs when a system spends excessive time:',
      'Swapping/pages handling instead of executing useful work',
      'Compiling code',
      'Scheduling the disk only',
      'Running BIOS',
      'A'
    ),

    q(
      'The TLB is used to speed up:',
      'Virtual-to-physical address translation',
      'Disk formatting',
      'Process creation',
      'File compression',
      'A'
    ),

    q(
      'Which file allocation method stores a file in a linked list of disk blocks?',
      'Contiguous allocation',
      'Linked allocation',
      'Indexed allocation',
      'Hashed allocation',
      'B'
    )

  ]

};


// =========================================
// EXAM 4
// COA + DLD
// 15 QUESTIONS
// =========================================

const coaExam = {

  title:
    'COA + Digital Logic Design',

  description:
    'Computer Organization, Architecture and Digital Logic Design practice.',

  questions: [

    q(
      'The 2’s complement of 0101 in 4 bits is:',
      '1010',
      '1011',
      '1100',
      '0100',
      'B'
    ),

    q(
      'Which gate is functionally complete by itself?',
      'XOR',
      'AND',
      'NAND',
      'NOT',
      'C'
    ),

    q(
      'The output of an XOR gate is 1 when:',
      'Both inputs are 0',
      'Both inputs are 1',
      'Inputs are different',
      'At least one input is 0',
      'C'
    ),

    q(
      'A flip-flop stores:',
      '1 bit',
      '2 bits',
      '1 byte',
      '4 bits',
      'A'
    ),

    q(
      'The program counter contains:',
      'Current/next instruction address',
      'Current data value',
      'ALU result only',
      'Stack contents',
      'A'
    ),

    q(
      'Which memory is generally fastest among these?',
      'Hard disk',
      'RAM',
      'Cache',
      'Optical disk',
      'C'
    ),

    q(
      'In a CPU, the ALU performs:',
      'Arithmetic and logical operations',
      'Only instruction fetching',
      'Only memory allocation',
      'Only I/O control',
      'A'
    ),

    q(
      'Pipelining primarily improves:',
      'Instruction throughput',
      'Instruction size',
      'RAM capacity',
      'Disk capacity',
      'A'
    ),

    q(
      'Which addressing mode places the operand value directly in the instruction?',
      'Immediate',
      'Indirect',
      'Indexed',
      'Register indirect',
      'A'
    ),

    q(
      'A multiplexer is a circuit that:',
      'Selects one of many inputs to one output',
      'Adds two binary numbers only',
      'Stores one bit permanently',
      'Counts clock pulses only',
      'A'
    ),

    q(
      'A decoder with n input lines can have at most:',
      'n outputs',
      '2n outputs',
      '2^n outputs',
      'n² outputs',
      'C'
    ),

    q(
      'The hexadecimal representation of binary 1111 is:',
      'A',
      'E',
      'F',
      '10',
      'C'
    ),

    q(
      'Which cache mapping technique maps each memory block to exactly one cache line?',
      'Fully associative',
      'Direct mapping',
      'Set associative',
      'Random mapping',
      'B'
    ),

    q(
      'The carry output of a half adder is produced by:',
      'OR',
      'XOR',
      'AND',
      'NOR',
      'C'
    ),

    q(
      'Which register temporarily holds data being transferred to or from memory?',
      'MAR',
      'MDR',
      'PC',
      'IR',
      'B'
    )

  ]

};


// =========================================
// EXAM 5
// DBMS + SQL
// 15 QUESTIONS
// =========================================

const dbmsExam = {

  title:
    'DBMS + SQL',

  description:
    'Database Management Systems, normalization, transactions, joins, indexing and SQL.',

  questions: [

    q(
      'A primary key must be:',
      'Nullable and duplicated',
      'Unique and not null',
      'Only numeric',
      'A foreign key',
      'B'
    ),

    q(
      'Which SQL command is used to retrieve rows?',
      'SELECT',
      'FETCHDB',
      'GET',
      'READ',
      'A'
    ),

    q(
      'Which clause filters rows before grouping?',
      'HAVING',
      'WHERE',
      'ORDER BY',
      'GROUP BY',
      'B'
    ),

    q(
      'Which clause filters groups after GROUP BY?',
      'WHERE',
      'HAVING',
      'FROM',
      'LIMIT',
      'B'
    ),

    q(
      'A foreign key primarily enforces:',
      'Referential integrity',
      'Data compression',
      'Sorting',
      'Encryption',
      'A'
    ),

    q(
      'Which normal form removes partial dependency on a composite key?',
      '1NF',
      '2NF',
      '3NF',
      'BCNF',
      'B'
    ),

    q(
      'Which normal form removes transitive dependency of non-key attributes?',
      '1NF',
      '2NF',
      '3NF',
      '4NF',
      'C'
    ),

    q(
      'Which JOIN returns only rows that have matching values in both tables?',
      'LEFT JOIN',
      'RIGHT JOIN',
      'FULL OUTER JOIN',
      'INNER JOIN',
      'D'
    ),

    q(
      'Which SQL aggregate function counts rows?',
      'SUM',
      'COUNT',
      'AVG',
      'TOTALROWS',
      'B'
    ),

    q(
      'What does COMMIT do in a transaction?',
      'Makes transaction changes permanent',
      'Deletes the database',
      'Creates an index',
      'Rolls back changes',
      'A'
    ),

    q(
      'Which property of transactions means all-or-nothing execution?',
      'Consistency',
      'Isolation',
      'Atomicity',
      'Durability',
      'C'
    ),

    q(
      'An index generally improves:',
      'Search/query performance',
      'Data redundancy',
      'Transaction rollback',
      'Table width',
      'A'
    ),

    q(
      'Which SQL statement changes existing rows?',
      'ALTER',
      'UPDATE',
      'CREATE',
      'DESCRIBE',
      'B'
    ),

    q(
      'Which SQL command removes selected rows from a table?',
      'DROP',
      'DELETE',
      'REMOVE TABLE',
      'CLEAR',
      'B'
    ),

    q(
      'A view in SQL is:',
      'A virtual table based on a query',
      'A physical hard disk',
      'A primary key',
      'A transaction log only',
      'A'
    )

  ]

};


// =========================================
// INSERT QUESTIONS
// =========================================

async function insertQuestions(
  examId,
  questions
) {

  const existing =
    await Question.find({
      examId
    })
    .select(
      'questionText displayOrder'
    )
    .lean();


  const existingTexts =
    new Set(
      existing.map(
        x =>
          x.questionText
            .trim()
            .toLowerCase()
      )
    );


  let nextOrder =
    existing.reduce(
      (
        max,
        x
      ) =>
        Math.max(
          max,
          Number(
            x.displayOrder
          ) || 0
        ),
      0
    ) + 1;


  const docs = [];


  for (
    const question
    of questions
  ) {

    const key =
      question.questionText
        .trim()
        .toLowerCase();


    if (
      existingTexts.has(key)
    ) {
      continue;
    }


    docs.push({

      ...question,

      examId,

      displayOrder:
        nextOrder++

    });


    existingTexts.add(key);

  }


  if (docs.length) {

    await Question.insertMany(
      docs
    );

  }


  return docs.length;

}


// =========================================
// CREATE EXAM
// =========================================

async function createExam(
  examinerId,
  config
) {

  const existing =
    await Exam.findOne({

      title:
        config.title,

      createdBy:
        examinerId

    });


  if (existing) {

    console.log(
      `Already exists: ${config.title}`
    );

    return;

  }


  const exam =
    await Exam.create({

      title:
        config.title,

      description:
        config.description,

      durationMinutes:
        NEW_EXAM_DURATION_MINUTES,

      totalMarks:
        config.questions.length * 4,

      negativeMarking:
        1,

      isPublished:
        true,

      createdBy:
        examinerId

    });


  const inserted =
    await insertQuestions(
      exam._id,
      config.questions
    );


  console.log(
    `Created: ${config.title} | ${inserted} questions | ${inserted * 4} marks`
  );

}


// =========================================
// MAIN
// =========================================

async function main() {

  await mongoose.connect(
    process.env.MONGO_URI
  );


  console.log(
    'Connected to MongoDB.'
  );


  // -----------------------------------------
  // FIND EXAMINER
  // -----------------------------------------

  const examiner =
    await User.findOne({

      email:
        EXAMINER_EMAIL,

      role:
        'examiner'

    })
    .select(
      '_id email name'
    );


  if (!examiner) {

    throw new Error(
      `Examiner not found: ${EXAMINER_EMAIL}`
    );

  }


  console.log(
    `Using examiner: ${examiner.name} (${examiner.email})`
  );


  // -----------------------------------------
  // ADD 7 QUESTIONS TO EXISTING EXAM
  // -----------------------------------------

  const existingExam =
    await Exam.findOne({

      title:
        EXISTING_EXAM_TITLE,

      createdBy:
        examiner._id

    });


  if (!existingExam) {

    throw new Error(
      `Existing exam not found: ${EXISTING_EXAM_TITLE}`
    );

  }


  const added =
    await insertQuestions(

      existingExam._id,

      existingExamAdditions

    );


  const existingQuestionCount =
    await Question.countDocuments({

      examId:
        existingExam._id

    });


  await Exam.updateOne(

    {
      _id:
        existingExam._id
    },

    {
      $set: {

        totalMarks:
          existingQuestionCount * 4

      }
    }

  );


  console.log(
    `Updated existing exam: ${EXISTING_EXAM_TITLE}`
  );

  console.log(
    `Added: ${added}`
  );

  console.log(
    `Total questions: ${existingQuestionCount}`
  );

  console.log(
    `Maximum marks: ${existingQuestionCount * 4}`
  );


  // -----------------------------------------
  // CREATE FIVE NEW EXAMS
  // -----------------------------------------

  const exams = [

    gateExam,

    oopsExam,

    osExam,

    coaExam,

    dbmsExam

  ];


  for (
    const examConfig
    of exams
  ) {

    await createExam(
      examiner._id,
      examConfig
    );

  }


  console.log('');
  console.log(
    '======================================'
  );

  console.log(
    'ALL EXAMS CREATED SUCCESSFULLY'
  );

  console.log(
    '======================================'
  );


  await mongoose.disconnect();

}


// =========================================
// ERROR HANDLING
// =========================================

main()
  .catch(
    async (error) => {

      console.error(
        'SEED FAILED:'
      );

      console.error(
        error
      );


      try {

        await mongoose.disconnect();

      } catch (_) {}


      process.exit(1);

    }
  );