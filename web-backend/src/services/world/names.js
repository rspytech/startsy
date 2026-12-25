// First names for the world's residents, by the language of their place, from the communities that live there. First names
// only: nobody's caste or religion is stored or shown anywhere. The same person always has the same name.
import { PLACES } from "./config.js";
import { hash } from "./people.js";

const NAMES = {
  Hindi: {
    M: "Amit Rahul Sanjay Rakesh Suresh Mukesh Vikas Deepak Manoj Pankaj Arjun Rohit Anil Vinod Ramesh Ashok Sunil Ajay Vijay Raju Imran Salman Aslam Farhan Irfan Naeem Shahid Javed Rizwan Aamir Gurpreet Harish Dinesh Santosh Birju Mohan Sohan Kailash Umesh Joseph Nikhil Aditya Ankit Sachin Chandan Lalit Gopal Bablu",
    F: "Priya Sunita Anita Pooja Neha Kavita Rekha Geeta Seema Meena Asha Usha Kiran Ritu Jyoti Shanti Pushpa Radha Nisha Komal Ayesha Shabana Rukhsar Nazia Farida Salma Zoya Rubina Parveen Heena Simran Mamta Sarita Babita Lata Savita Suman Rani Phoolmati Mary Shreya Anjali Kajal Nandini Preeti Sapna Tara Vimla",
  },
  Marathi: {
    M: "Sachin Ganesh Mahesh Santosh Nitin Prashant Rohan Omkar Aniket Swapnil Vaibhav Tushar Sagar Kiran Vilas Dattatray Pandurang Bhaskar Kunal Akshay Imran Asif Sameer Altaf Yusuf Siddharth Rahul Milind Vishal Sandesh Peter Francis Shrikant Atul Mandar Kedar Baban Tukaram Nilesh Yogesh",
    F: "Sneha Pallavi Vaishali Manisha Swati Rupali Ashwini Shubhangi Mrunal Snehal Archana Vandana Sunanda Mangal Lata Shaila Prajakta Tejal Gauri Rutuja Shabnam Yasmin Rehana Tabassum Nilofer Sujata Ramabai Kavita Sangita Surekha Maria Anita Madhuri Smita Jayashree Shobha Kusum Alka Aarti Pratiksha",
  },
  Kannada: {
    M: "Manjunath Ravi Kiran Prakash Naveen Girish Shivakumar Basavaraj Harish Lokesh Nagaraj Raghu Sharath Darshan Chetan Santosh Mahadev Siddappa Yogesh Vinay Imtiaz Rafiq Mubarak Syed Nawaz Anthony Joseph Srinivas Umesh Prasad Hanumanth Mallikarjun Pavan Rakshith Suhas Jagadish",
    F: "Lakshmi Kavya Divya Roopa Shwetha Pavithra Rashmi Nandini Savitha Manjula Bhagya Shobha Anitha Chaitra Sindhu Megha Parvathi Gowramma Sumithra Deepa Fathima Shaheen Nasreen Reshma Shabana Mary Grace Veena Usha Netravathi Ambika Vidya Asha Sahana Yashaswini Radhika",
  },
  Telugu: {
    M: "Ravi Srinivas Venkatesh Ramesh Suresh Kiran Mahesh Naresh Rajesh Praveen Chandu Sai Harsha Charan Anil Krishna Yadagiri Narsimha Mallesh Shankar Ahmed Khaja Mahmood Akbar Osman John David Prabhakar Satish Upendra Raghavendra Bhaskar Ganesh Vamsi Tarun Laxman",
    F: "Lakshmi Swathi Sravani Anusha Padma Sujatha Sunitha Bhavani Madhavi Sirisha Haritha Mounika Kavitha Jyothi Saroja Rajitha Navya Keerthi Lavanya Aruna Ayesha Shaheda Asma Farzana Sumaiya Mary Esther Rani Yellamma Vijaya Durga Ramya Latha Prasanna Sandhya Manasa",
  },
  Tamil: {
    M: "Karthik Murugan Senthil Kumar Suresh Prabhu Vignesh Arun Dinesh Saravanan Selvam Anbu Bala Mani Rajan Ganesan Muthu Vel Ashwin Gokul Abdul Kader Ibrahim Rahim Nazeer Antony Xavier Joseph Sathish Vijay Ezhil Kathir Elango Palani Ramesh Siva",
    F: "Priya Divya Lakshmi Meena Kavitha Selvi Malar Revathi Nithya Deepa Saranya Janani Uma Gayathri Thenmozhi Chitra Amudha Vasantha Rani Kala Fathima Noor Rahmath Jameela Mary Jenifer Stella Abinaya Kamala Sudha Vidhya Sangeetha Pavithra Devi Poongodi Anitha",
  },
  Bengali: {
    M: "Subhas Sourav Anirban Arindam Partha Debasish Tapan Biswajit Sandip Abhijit Sujoy Prosenjit Rana Kaushik Gautam Dipankar Bikash Ratan Shyamal Rafiqul Abdul Mizanur Habib Jamal Karim Alamgir Joydeep Subrata Swapan Nirmal Paltu Robin Michael Tuhin Arnab Sayan",
    F: "Ananya Moumita Sharmila Rupa Tanushree Paramita Sudeshna Mitali Shampa Kakoli Sumana Purnima Rina Bina Mala Chandana Debjani Ishita Poulami Soma Rehana Nasima Halima Sabina Fatema Taslima Rokeya Jharna Kalpana Archana Sarala Piyali Shreya Mousumi Lakshmi Agnes",
  },
  Gujarati: {
    M: "Jignesh Hardik Nilesh Bhavesh Paresh Chirag Ketan Mehul Dhaval Kalpesh Ashwin Vipul Jayesh Harsh Mitesh Kirit Bharat Dinesh Rajesh Mukesh Salim Yusuf Imran Farook Ilyas Arbaz Parth Yash Vishal Haresh Ramesh Kanti Bhikhu Manu Rustom Jenish",
    F: "Hetal Komal Bhavna Falguni Jignasha Kajal Dipti Nita Rekha Sejal Payal Krupa Mital Heena Alpa Darshana Kokila Ila Manjula Hansa Shabnam Rehana Zarina Mumtaz Farzana Urvi Dhara Janki Riddhi Varsha Jaya Champa Lila Roshan Bhumi Kinjal",
  },
  Malayalam: {
    M: "Anoop Vishnu Rajeev Biju Shaji Manoj Sreejith Arun Jithin Suresh Unni Ratheesh Vinod Anand Hari Sajeev Faisal Shihab Rasheed Nizar Ashraf Basheer Thomas George Jose Mathew Binu Shibu Rahul Akhil Gopi Raghavan Sunil Pradeep Joby Midhun",
    F: "Anjali Remya Sreeja Lakshmi Divya Asha Bindu Smitha Sindhu Nisha Maya Latha Ammini Geetha Reshmi Athira Fathima Shameena Rahna Sajna Suhara Ayisha Mary Annie Sheeba Jincy Leena Rosamma Devika Aswathy Parvathy Radha Shobhana Beena Merin Soumya",
  },
  Assamese: {
    M: "Bhaskar Pranjal Ranjan Hemanta Dipak Nayan Jitul Mridul Partha Kamal Anup Manash Biren Utpal Tarun Rituraj Lakhyajit Rahim Saiful Nurul Mofidul Hussain John Lalthan Tashi Tenzin Khamba Thomas Bipul Pradip Gautam Samir Imran Robin Mohan Lien",
    F: "Rupali Junmoni Barnali Dipali Mousumi Nabanita Pallabi Rimpi Gitanjali Mamoni Himani Bhanita Ranjita Anjana Rekha Minoti Sabina Rejina Hasina Jahanara Marina Mary Lalrin Mercy Dolma Pema Thoibi Ibeyaima Nirmali Karabi Swapna Tulika Purabi Ayang Jyotsna Banti",
  },
  Odia: {
    M: "Bijay Prakash Sanjay Manas Rakesh Subrat Debasis Santosh Ashok Pradeep Tapan Biswajit Sarat Gopal Jagan Dillip Ranjan Kailash Trilochan Bhabani Sk Rahim Nasir Imtiaz Salim Daniel Samuel Chitta Alok Suresh Nihar Pabitra Laxman Budhu Amar Satya".replace("Sk ", ""),
    F: "Sasmita Mamata Sabita Puspa Gitanjali Lipika Itishree Subhashree Rashmita Pramila Kuni Basanti Minati Saraswati Jhunu Sandhya Swarna Anita Rina Banita Shabana Nasreen Salma Rubina Mary Sushila Malati Arati Laxmi Tulasi Champa Bijaya Nirupama Sunita Pratima Lili",
  },
  Punjabi: {
    M: "Gurpreet Harpreet Manpreet Jaspreet Baljit Sukhwinder Kulwinder Amandeep Navdeep Hardeep Rajinder Paramjit Satnam Balwinder Lakhwinder Jagdeep Ravinder Sandeep Rohit Vikram Amit Sunil Ashok Rakesh Imran Yusuf Masih Daniel Gagandeep Tejinder Arshdeep Karan Mohinder Surjit Nirmal Kuldeep",
    F: "Simran Harleen Manpreet Jasleen Navneet Kulwant Amrit Balwinder Paramjit Rajwinder Sukhpreet Gurleen Kiran Pooja Neelam Sunita Asha Ritu Seema Anjali Shabnam Nasreen Mary Rosy Harjit Jaswinder Mandeep Ramandeep Daljit Preet Surinder Gagan Lovepreet Veerpal Reena Komal",
  },
};
const LIST = Object.fromEntries(Object.entries(NAMES).map(([language, l]) => [language, { M: l.M.split(" "), F: l.F.split(" ") }]));

export const nameOf = (a) => { const l = LIST[PLACES[a.p][5]][a.g]; return l[(hash(`name|${a.id}|${a.g}`) >>> 0) % l.length]; };
