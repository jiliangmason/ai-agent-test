/**
 * Sample Knowledge Base Documents
 * Mock company policies and documentation for testing RAG
 */

export const sampleDocuments = [
  {
    content: `# Company Vacation Policy

All full-time employees are entitled to 15 days of paid vacation per year. Vacation days accrue at a rate of 1.25 days per month of employment.

Employees must request vacation time at least 2 weeks in advance through the HR portal. Managers will approve or deny requests within 3 business days.

Unused vacation days can be carried over to the next year, up to a maximum of 5 days. Any excess days will be forfeited.

Vacation days cannot be cashed out upon termination, except where required by local law.`,
    metadata: {
      source: 'hr_handbook.pdf',
      title: 'Vacation Policy',
      author: 'HR Department',
      date: '2026-01-01',
    },
  },
  {
    content: `# Remote Work Guidelines

Employees may work remotely up to 3 days per week with manager approval. Remote work days must be scheduled in advance and communicated to the team.

Remote workers must:
- Be available during core hours (10 AM - 4 PM local time)
- Attend all required meetings via video conference
- Maintain a dedicated workspace with reliable internet (minimum 25 Mbps)
- Respond to messages within 2 hours during working hours

Equipment provided: Laptop, monitor, keyboard, mouse. Additional equipment requests can be submitted to IT.

Remote work privileges may be revoked if performance or communication issues arise.`,
    metadata: {
      source: 'hr_handbook.pdf',
      title: 'Remote Work Policy',
      author: 'HR Department',
      date: '2026-01-01',
    },
  },
  {
    content: `# Product Return Policy

Customers can return products within 30 days of purchase for a full refund. Products must be in original condition with all packaging and accessories.

Return Process:
1. Initiate return request on our website or contact customer service
2. Receive return shipping label via email
3. Pack item securely and attach label
4. Drop off at any authorized shipping location
5. Refund processed within 5-7 business days after we receive the item

Exceptions:
- Opened software or digital products cannot be returned
- Custom or personalized items are not eligible for return
- Clearance items are final sale

Shipping costs for returns are customer responsibility unless the item is defective or we shipped the wrong product.`,
    metadata: {
      source: 'customer_service_guide.pdf',
      title: 'Return Policy',
      author: 'Customer Service Team',
      date: '2025-12-15',
    },
  },
  {
    content: `# Technical Support SLA

Standard Support (included with all plans):
- Response time: 24 hours
- Email and chat support
- Available Monday-Friday, 9 AM - 5 PM EST

Priority Support (Premium plan):
- Response time: 4 hours
- 24/7 phone, email, and chat support
- Dedicated support engineer
- $299/month

Enterprise Support (Enterprise plan):
- Response time: 1 hour for critical issues
- 24/7 phone, email, and chat support
- Dedicated account manager
- Custom SLA available
- Quarterly business reviews
- Custom pricing

Critical issue: System down, major functionality unavailable
High priority: Important feature not working, workaround available
Normal priority: Minor issues, feature requests`,
    metadata: {
      source: 'technical_support_sla.pdf',
      title: 'Support Service Level Agreement',
      author: 'Support Team',
      date: '2026-01-10',
    },
  },
  {
    content: `# 公司休假政策
    
全职员工每年享有15天带薪年假。年假按月累积，每月累积1.25天。

员工必须至少提前2周通过HR门户网站提交休假申请。经理将在3个工作日内批准或拒绝申请。

未使用的年假可以结转到下一年，最多可结转5天。超过5天的部分将自动作废。

除非当地法律另有规定，否则员工离职时未使用的年假不能兑换成现金。`,
    metadata: {
      source: '员工手册_v1.pdf',
      title: '年假政策',
      author: '人力资源部',
      date: '2026-01-01',
    },
  },
  {
    content: `# 远程办公指南

在经理批准的情况下，员工每周最多可以远程办公3天。远程办公日期必须提前安排并告知团队。

远程办公人员必须：
- 在核心工作时间（当地时间上午10点至下午4点）保持在线
- 通过视频会议参加所有必选会议
- 拥有可靠互联网连接的专用工作空间（最低25 Mbps）
- 在工作时间内2小时内回复消息

提供的设备：笔记本电脑、显示器、键盘、鼠标。额外的设备申请可以提交给IT部门。

如果出现绩效或沟通问题，远程办公权限可能会被撤销。`,
    metadata: {
      source: '员工手册_v1.pdf',
      title: '远程办公政策',
      author: '人力资源部',
      date: '2026-01-01',
    },
  },
  {
    content: `# 产品退货政策

客户可以在购买后30天内退回产品并获得全额退款。产品必须处于原始状态，配有所有包装和配件。

退货流程：
1. 在我们的网站上发起退货请求或联系客服
2. 通过电子邮件接收退货运输标签
3. 安全包装物品并贴上标签
4. 在任何授权的运输点寄出
5. 在我们收到物品后的5-7个工作日内处理退款

例外情况：
- 已拆封的软件或数字产品不能退货
- 定制或个性化物品不符合退货条件
- 清仓商品为最终销售，不予退换

除非物品有缺陷或我们发错货，否则退货的运输费用由客户承担。`,
    metadata: {
      source: '客户服务指南.pdf',
      title: '退货政策',
      author: '客服团队',
      date: '2025-12-15',
    },
  },
  {
    content: `# 技术支持 SLA

标准支持（包含在所有方案中）：
- 响应时间：24小时
- 电子邮件和聊天支持
- 服务时间：周一至周五，东部时间上午9点至下午5点

优先支持（高级方案）：
- 响应时间：4小时
- 24/7 电话、电子邮件和聊天支持
- 专用支持工程师
- $299/月

企业支持（企业方案）：
- 紧急问题响应时间：1小时
- 24/7 电话、电子邮件和聊天支持
- 专用客户经理
- 可提供定制 SLA
- 季度业务审查
- 定制价格

紧急问题：系统瘫痪，主要功能不可用
高优先级：重要功能无法使用，有临时解决方案
正常优先级：次要问题，功能请求`,
    metadata: {
      source: '技术支持SLA.pdf',
      title: '支持服务水平协议',
      author: '支持团队',
      date: '2026-01-10',
    },
  },
];
