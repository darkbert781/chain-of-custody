# Chapter 4: Findings and Discussion

---

## 4.1 Findings

This section presents the outcomes of the research, development, and testing phases of the blockchain-based chain of custody system. The findings are categorized into theoretical research insights, practical development outcomes, existing system evaluations, and system testing results.

### 4.1.1 Findings Based on Research
The foundational research into digital forensics revealed that maintaining an unbroken, verifiable chain of custody (CoC) is the most critical factor for evidence admissibility in court. The literature review highlighted a significant shift towards decentralized solutions to combat insider threats. While state-of-the-art (SOTA) research demonstrates that blockchain technology provides necessary immutability, most existing implementations (such as those on Ethereum or Hyperledger) struggle with scalability and impose high computational overhead or gas fees on end-users. Furthermore, traditional public blockchains suffer from miner dependence, which introduces latency and potential centralization risks that are unacceptable for rapid forensic workflows.

### 4.1.2 Existing System Findings
A baseline assessment of current Chain of Custody systems in Zambia demonstrated critical vulnerabilities. The findings show that existing procedures are largely paper-based or rely on simple, centralized databases. These systems are highly susceptible to:
*   **Insider Manipulation and Tampering:** Because centralized databases lack cryptographic immutability, privileged users can alter records without detection.
*   **Human Error:** Manual recording procedures frequently lead to transcription errors, missing paperwork, and incomplete logs, which compromise evidence authenticity and result in contested or dismissed cases in court.
*   **Lack of Transparency:** The absence of real-time, unchangeable tracking makes it difficult to audit the movement of evidence or settle disputes regarding evidence handling.

### 4.1.3 User Requirement Findings
Through baseline surveys and interviews with forensic investigators, police officers, and legal practitioners, several strict requirements were identified:
1.  **Tamper-Proof Integrity:** The system must mathematically guarantee that evidence has not been altered from the moment of collection to court presentation.
2.  **Scalability for Large Datasets:** Digital forensics increasingly involves massive multimedia files and disk images, requiring a storage solution that does not cause performance degradation.
3.  **Usability Without Cryptocurrency:** Police and legal experts cannot be overburdened with handling blockchain tokens or paying transaction fees.
4.  **Privacy and Access Control:** Sensitive forensic information cannot be stored plainly on a public ledger; strict role-based access must be enforced.

### 4.1.4 Proposed System Features
To address these requirements, the proposed system was designed on the Internet Computer Protocol (ICP) with the following features:
*   **Reverse-Gas Model:** Utilizing ICP's unique "cycles wallet" approach, the system administrator prepays the compute cycles. This completely eliminates the gas burden for officers and prosecutors, allowing them to use the system like a traditional web application without needing cryptocurrency tokens.
*   **Hybrid Storage Architecture:** The system adopts a hybrid approach to ensure scalability. Cryptographic hashes (anchors), metadata, and small files are stored directly on-chain within ICP canisters, while large forensic files (e.g., videos, memory dumps) are conceptually designated for off-chain decentralized storage (e.g., IPFS/Cloud), mathematically bound to the on-chain metadata via SHA-256 hashing.
*   **Canister Smart Contracts for Automation:** Custodial procedures (registration, transfers, audits) are translated into automated Motoko smart contracts, guaranteeing transparent and impenetrable processes without middlemen.
*   **Certified ICP Dapp & Internet Identity:** The frontend interfaces securely with Internet Identity (WebAuthn/FIDO2) for safe, phishing-resistant authentication, while certified queries ensure that responses are verifiable and admissible in court.

### 4.1.5 System Development Findings
The development process on the Internet Computer yielded several technical findings:
*   **Elimination of Miner Dependence:** ICP’s Chain Key Technology and threshold signature consensus provided high throughput and fast finality without relying on external proof-of-work miners, directly solving the latency issues found in traditional blockchains.
*   **Data Structure Efficiency:** Utilizing Motoko's `mo:core/Map` (hash maps) for stable storage (`userMap`, `evidenceMap`, etc.) provided the O(log n) performance crucial for handling high-volume forensic data efficiently.
*   **Security by Compartmentalization:** Separating the application into distinct canisters (Evidence Registry, Custody Log, Access Control) proved highly effective in maintaining privacy and reducing the attack surface.

### 4.1.6 System Testing and Evaluation Results
The system underwent rigorous functional testing to validate its security and performance:
*   **Integrity Verification:** The system successfully detected any simulated tampering. The hash anchor stored on the ICP canister perfectly matched the client-side re-hashing of the evidence files, proving the effectiveness of the hybrid storage model.
*   **Automation Effectiveness:** The smart contracts flawlessly automated the custody workflow. The two-party transfer system (requiring explicit acceptance) successfully prevented unauthorized changes to the custody chain.
*   **Performance:** Metadata transactions and custody transfers completed rapidly, aligning with ICP's fast subnet consensus latency, demonstrating that the system can scale effectively for high-volume data environments without the bottlenecks of traditional blockchains.

---

## 4.2 Discussion of Findings

### 4.2.1 Discussion Based on Research Objectives
The primary objectives of this research were to design smart contracts for automating custody, assess ICP scalability for high-volume forensic data, and evaluate hybrid storage models. The findings confirm that these objectives were met. The Motoko smart contracts successfully automated the Chain of Custody rules, removing the need for vulnerable manual logging. Furthermore, the evaluation of the hybrid storage model demonstrated that anchoring off-chain data with on-chain cryptographic hashes effectively balances the need for massive scalability with the strict legal requirement for data integrity. The implementation proved that ICP is uniquely suited for judicial operations due to its reverse-gas model.

### 4.2.2 Comparison with Previous Studies
Previous studies (such as those by Kim et al., 2021, and Ahmad et al., 2020) heavily emphasized the use of Ethereum, Consortium, or Permissioned blockchains. However, those studies universally encountered "miner dependence," resulting in transaction latency, scalability constraints, and the impractical requirement for end-users to pay gas tokens for each transaction. 

This project departs significantly from that paradigm. By building on the Internet Computer Protocol, the system successfully removes miner reliance and utilizes the reverse-gas model, addressing a critical usability gap identified in the literature. Furthermore, while previous multi-tier architectures (e.g., Brotsis et al., 2023) faced trust challenges in off-chain dependencies, this project's integration of certified queries and ICP's native Web integration provides a higher degree of cryptographic verifiability directly in the browser, presenting a more cohesive architecture than previous state-of-the-art models.

### 4.2.3 Chapter Summary
This chapter presented the comprehensive findings from the research, development, and testing of the blockchain-based chain of custody system. The baseline study confirmed that current paper-based and centralized systems in Zambia are highly vulnerable to human error and insider threats. The system evaluation confirmed that the proposed ICP architecture successfully resolves these flaws by enforcing cryptographic binding, smart contract automation, and an immutable audit trail. The discussion highlighted how leveraging ICP's reverse-gas model and hybrid storage approach allowed the project to surpass the usability and scalability limitations of previous blockchain studies. The working prototype stands as a tangible validation that secure, scalable, and privacy-preserving digital evidence management is highly effective on the Internet Computer.
